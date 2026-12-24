const crypto = require("crypto");
const { Redis } = require("@upstash/redis");
const DEFAULTS = require("../public/menus.json");

const CATS = ["한식", "중식", "일식", "양식", "분식", "아시안", "고기", "패스트푸드", "해산물", "해장", "야식·술안주", "건강식", "디저트·카페"];
const MOODS = ["soup", "spicy", "light", "hearty", "rice", "noodle", "sweet"];
const ALG = ["egg", "milk", "buckwheat", "peanut", "nut", "soy", "wheat", "crustacean", "fish", "shellfish", "squid", "pork", "beef", "chicken", "tomato"];
const DIS = ["cilantro", "cucumber", "mushroom", "offal", "raw"];
const DEFAULT_ALG = Object.fromEntries(DEFAULTS.map((m) => [m.id, m.a || []]));
const DEFAULT_S = Object.fromEntries(DEFAULTS.map((m) => [m.id, m.s || []]));
const DEFAULT_K = Object.fromEntries(DEFAULTS.map((m) => [m.id, { k: m.k || "meal", p: m.p || [] }]));
const KINDS = ["meal", "side", "snack"];
const DEFAULT_DIS = Object.fromEntries(DEFAULTS.map((m) => [m.id, m.d || []]));
const KEY = "menus";

let redis = null;
function db() {
  if (redis) return redis;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redis = new Redis({ url, token });
  return redis;
}

const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

async function list() {
  const r = db();
  if (!r) return null;
  const all = await r.hgetall(KEY);
  if (!all || !Object.keys(all).length) return { menus: DEFAULTS, seeded: false };
  // 알레르기 정보가 생기기 전에 저장된 메뉴는 기본값으로 채운다
  const menus = Object.entries(all).map(([id, v]) => {
    const m = { id, ...parse(v) };
    // 주재료(a)와 양념·가게별(s)로 나누기 전에 저장된 메뉴는 기본값으로 나누고, 기본값에 없으면 전부 a로 둔다
    if (!Array.isArray(m.s)) {
      if (DEFAULT_ALG[id]) { m.a = DEFAULT_ALG[id]; m.s = DEFAULT_S[id]; }
      else { m.a = Array.isArray(m.a) ? m.a : []; m.s = []; }
    }
    if (!Array.isArray(m.d)) m.d = DEFAULT_DIS[id] || [];
    if (!Array.isArray(m.a)) m.a = DEFAULT_ALG[id] || [];
    // 식사·곁들이·간식 구분이 생기기 전에 저장된 메뉴는 기본값(없으면 식사)으로 채운다
    if (!KINDS.includes(m.k)) { const k = DEFAULT_K[id] || { k: "meal", p: [] }; m.k = k.k; if (!Array.isArray(m.p)) m.p = k.p; }
    if (!Array.isArray(m.p)) m.p = [];
    return m;
  });
  menus.sort((a, b) => a.id.localeCompare(b.id));
  return { menus, seeded: true };
}

// 처음 편집할 때 기본 메뉴를 저장소에 옮겨 담는다
async function ensureSeeded() {
  const r = db();
  if ((await r.hlen(KEY)) > 0) return;
  const fields = {};
  for (const { id, ...m } of DEFAULTS) fields[id] = JSON.stringify(m);
  await r.hset(KEY, fields);
}

function validate(body, menus) {
  const n = typeof body.n === "string" ? body.n.trim().replace(/\s+/g, " ") : "";
  if (!n || n.length > 30) return { error: "메뉴 이름은 1~30자로 적어 주세요." };
  const c = Array.isArray(body.c) ? CATS.filter((x) => body.c.includes(x)) : [];
  if (!c.length) return { error: "종류를 하나 이상 골라 주세요." };
  const t = Array.isArray(body.t) ? MOODS.filter((x) => body.t.includes(x)) : [];
  const a = Array.isArray(body.a) ? ALG.filter((x) => body.a.includes(x)) : [];
  const s = Array.isArray(body.s) ? ALG.filter((x) => body.s.includes(x) && !a.includes(x)) : [];
  const d = Array.isArray(body.d) ? DIS.filter((x) => body.d.includes(x)) : [];
  const k = KINDS.includes(body.k) ? body.k : "meal";
  const p = k === "meal" && Array.isArray(body.p)
    ? [...new Set(body.p.filter((x) => typeof x === "string").map((x) => x.trim().replace(/\s+/g, " ")).filter((x) => x && x.length <= 30 && x !== n))].slice(0, 5)
    : [];
  const id = typeof body.id === "string" && /^[a-z0-9]{1,40}$/i.test(body.id) ? body.id : "u" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex");
  if (menus.some((m) => m.n === n && m.id !== id)) return { error: "같은 이름의 메뉴가 이미 있어요." };
  return { id, data: { n, c, t, a, s, d, k, p } };
}

// 변경 기록: 메뉴를 추가·수정·삭제할 때마다 바뀌기 전과 후를 남긴다 (최근 300개)
const LOG = "menus:log";
const LOG_MAX = 300;
const strip = (m) => (m ? { n: m.n, c: m.c, t: m.t, a: m.a, s: m.s, d: m.d, k: m.k, p: m.p } : null);
async function log(op, id, before, after, ref) {
  const e = { h: "h" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"), t: Date.now(), op, id, n: (after || before || {}).n || "", before: strip(before), after: strip(after) };
  if (ref) e.ref = ref;
  await db().lpush(LOG, JSON.stringify(e));
  await db().ltrim(LOG, 0, LOG_MAX - 1);
}
async function history() {
  const r = db();
  if (!r) return [];
  return ((await r.lrange(LOG, 0, LOG_MAX - 1)) || []).map(parse);
}

async function save(body, op, ref) {
  await ensureSeeded();
  const { menus } = await list();
  const v = validate(body, menus);
  if (v.error) return v;
  const before = menus.find((m) => m.id === v.id) || null;
  await db().hset(KEY, { [v.id]: JSON.stringify(v.data) });
  await log(op || (before ? "edit" : "add"), v.id, before, v.data, ref);
  return { ok: true };
}

async function remove(id, op, ref) {
  await ensureSeeded();
  const { menus } = await list();
  const before = menus.find((m) => m.id === String(id)) || null;
  await db().hdel(KEY, String(id));
  if (before) await log(op || "delete", String(id), before, null, ref);
  return { ok: true };
}

// 기록 하나를 되돌린다: 그 변경 전 상태로 메뉴를 다시 써 넣는다 (추가였다면 지운다)
async function restore(h) {
  const e = (await history()).find((x) => x.h === h);
  if (!e) return { error: "그 기록을 찾지 못했어요. 오래돼서 지워졌을 수 있어요." };
  if (e.before) return save({ id: e.id, ...e.before }, "restore", h);
  return remove(e.id, "restore", h);
}

function isAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD;
  const given = req.headers["x-admin-password"];
  if (!pw || typeof given !== "string" || !given) return false;
  const h = (s) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(pw), h(given));
}

// 비밀번호를 틀린 횟수는 IP 대신 IP의 해시로 센다. 10분 안에 5번 틀리면 30분 동안 막는다.
const FAIL_MAX = 5;
function clientKey(req) {
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  return crypto.createHash("sha256").update((process.env.ADMIN_PASSWORD || "todays-menu") + "|login|" + ip).digest("hex").slice(0, 32);
}
// 로그인하면 비밀번호 대신 12시간짜리 서명 토큰을 준다. 비밀번호를 바꾸면 기존 토큰은 모두 무효가 된다.
const TOKEN_TTL = 12 * 3600 * 1000;
const sign = (exp) => crypto.createHmac("sha256", process.env.ADMIN_PASSWORD).update("admin|" + exp).digest("base64url");
function makeToken() {
  const exp = Date.now() + TOKEN_TTL;
  return exp.toString(36) + "." + sign(exp);
}
function tokenOk(t) {
  if (typeof t !== "string" || !process.env.ADMIN_PASSWORD) return false;
  const [e, s] = t.split(".");
  const exp = parseInt(e, 36);
  if (!exp || exp < Date.now() || !s) return false;
  const a = Buffer.from(sign(exp)), b = Buffer.from(s);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function adminCheck(req) {
  const tok = req.headers["x-admin-token"];
  if (tokenOk(tok)) return { ok: true, token: true };
  const given = req.headers["x-admin-password"];
  if (tok && !given) return { ok: false, status: 401, error: "로그인이 만료됐어요. 다시 로그인해 주세요." };
  if (typeof given !== "string" || !given) return { ok: false, status: 401, error: "관리자만 할 수 있어요." };
  const r = db();
  const k = "login:fail:" + clientKey(req);
  if (r && Number((await r.get(k)) || 0) >= FAIL_MAX)
    return { ok: false, status: 429, error: "비밀번호를 여러 번 틀려서 30분 동안 로그인할 수 없어요." };
  if (isAdmin(req)) {
    if (r) await r.del(k);
    return { ok: true };
  }
  if (r) {
    const n = await r.incr(k);
    if (n === 1) await r.expire(k, 600);
    if (n >= FAIL_MAX) {
      await r.expire(k, 1800);
      return { ok: false, status: 429, error: "비밀번호를 여러 번 틀려서 30분 동안 로그인할 수 없어요." };
    }
    return { ok: false, status: 401, error: `비밀번호가 맞지 않아요. ${FAIL_MAX - n}번 더 틀리면 30분 동안 막혀요.` };
  }
  return { ok: false, status: 401, error: "비밀번호가 맞지 않아요." };
}

module.exports = { db, list, save, remove, isAdmin, adminCheck, makeToken, history, restore };
