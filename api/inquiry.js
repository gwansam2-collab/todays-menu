const crypto = require("crypto");
const { db, adminCheck } = require("../lib/store");

const KEY = "inquiries";
const MAX = 500;
const DAY_ALL = 100; // 모든 사람 합쳐 하루에 받는 문의 수
const TYPES = ["menu", "info", "bug", "etc"];
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);
const clip = (v, n) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, n) : "");

// IP는 저장하지 않고, 하루 단위로 바뀌는 해시로만 보내기 횟수를 센다
function who(req) {
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ADMIN_PASSWORD || "todays-menu";
  return { id: crypto.createHash("sha256").update(salt + "|" + day + "|" + ip).digest("hex").slice(0, 32), day };
}

async function all(r) {
  const h = (await r.hgetall(KEY)) || {};
  return Object.entries(h).map(([id, v]) => ({ id, ...parse(v) })).sort((a, b) => b.t - a.t);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const r = db();
    if (!r) return res.status(503).json({ error: "저장소가 연결되지 않아 지금은 문의를 받을 수 없어요." });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    if (req.method === "POST" && !body.action) {
      // 사람 눈에 안 보이는 칸에 값이 있으면 자동 프로그램으로 보고 조용히 버린다
      if (body.website) return res.status(200).json({ ok: true });
      const text = clip(body.text, 1000);
      if (!text) return res.status(400).json({ error: "내용을 적어 주세요." });
      const w = who(req);
      if (!(await r.set(`inq:rl:${w.id}`, 1, { nx: true, ex: 60 })))
        return res.status(429).json({ error: "조금 전에 보내셨어요. 1분 뒤에 다시 보내 주세요." });
      const n = await r.incr(`inq:day:${w.id}`);
      if (n === 1) await r.expire(`inq:day:${w.id}`, 86400);
      if (n > 10) return res.status(429).json({ error: "오늘은 더 보낼 수 없어요. 내일 다시 보내 주세요." });
      const total = await r.incr(`inq:all:${w.day}`);
      if (total === 1) await r.expire(`inq:all:${w.day}`, 86400 * 2);
      if (total > DAY_ALL) return res.status(429).json({ error: "오늘 문의가 너무 많이 들어와서 잠시 쉬고 있어요. 내일 다시 보내 주세요." });
      // 문의함이 가득 차면 읽은 문의부터 지우고, 안 읽은 문의만 가득하면 새 문의를 받지 않는다 (진짜 문의가 밀려나지 않게)
      const cur = await all(r);
      if (cur.length >= MAX) {
        const read = cur.filter((x) => x.read).slice(-(cur.length - MAX + 1));
        if (!read.length) return res.status(503).json({ error: "문의함이 가득 찼어요. 운영자가 확인한 뒤에 다시 보내 주세요." });
        await r.hdel(KEY, ...read.map((x) => x.id));
      }
      const item = {
        t: Date.now(),
        type: TYPES.includes(body.type) ? body.type : "etc",
        text,
        contact: clip(body.contact, 100),
        menu: clip(body.menu, 30),
        read: false,
      };
      const id = "q" + item.t.toString(36) + crypto.randomBytes(3).toString("hex");
      await r.hset(KEY, { [id]: JSON.stringify(item) });
      return res.status(200).json({ ok: true });
    }

    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    if (req.method === "GET") return res.status(200).json({ items: await all(r) });
    if (req.method === "POST" && body.action === "read") {
      const ids = (Array.isArray(body.ids) ? body.ids : [body.id]).filter((x) => typeof x === "string");
      const cur = (await r.hgetall(KEY)) || {};
      const upd = {};
      for (const id of ids) if (cur[id]) upd[id] = JSON.stringify({ ...parse(cur[id]), read: body.read !== false });
      if (Object.keys(upd).length) await r.hset(KEY, upd);
      return res.status(200).json({ items: await all(r) });
    }
    if (req.method === "DELETE") {
      if (typeof body.id !== "string") return res.status(400).json({ error: "지울 문의를 골라 주세요." });
      await r.hdel(KEY, body.id);
      return res.status(200).json({ items: await all(r) });
    }
    return res.status(405).json({ error: "지원하지 않는 요청이에요." });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
