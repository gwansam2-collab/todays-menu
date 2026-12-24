const test = require("node:test");
const assert = require("node:assert/strict");
const { call, reset, S } = require("./helpers");

const login = async (pw = "test-password-1", ip = "1.1.1.1") => call("login", { method: "POST", headers: { "x-admin-password": pw, "x-real-ip": ip } });
const auth = (tok) => ({ "x-admin-token": tok });

test.beforeEach(reset);

test("메뉴 목록은 누구나 볼 수 있고, 저장소가 비어 있으면 기본 메뉴를 준다", async () => {
  const r = await call("menus");
  assert.equal(r.status, 200);
  assert.equal(r.json.seeded, false);
  assert.ok(r.json.menus.length > 200);
  assert.match(r.headers["cache-control"], /s-maxage=60/);
  const fresh = await call("menus", { query: { fresh: "1" } });
  assert.equal(fresh.headers["cache-control"], "no-store");
});

test("비밀번호로 로그인하면 토큰을 주고, 토큰으로 메뉴를 고칠 수 있다", async () => {
  const r = await login();
  assert.equal(r.status, 200);
  assert.equal(r.json.user, "관리자");
  const menus = (await call("menus")).json.menus;
  const z = menus.find((m) => m.n === "짜장면");
  const e = await call("menus", { method: "POST", headers: auth(r.json.token), body: { ...z, v: true } });
  assert.equal(e.status, 200);
  assert.equal(e.json.menus.find((m) => m.id === z.id).v, true);
});

test("토큰이 없거나 망가졌으면 고칠 수 없다", async () => {
  assert.equal((await call("menus", { method: "POST", body: { n: "x", c: ["한식"] } })).status, 401);
  assert.equal((await call("menus", { method: "POST", headers: auth("abc.def.ghi"), body: { n: "x", c: ["한식"] } })).status, 401);
  const expired = (Date.now() - 1000).toString(36) + "." + Buffer.from("관리자").toString("base64url") + ".x";
  assert.equal((await call("history", { headers: auth(expired) })).status, 401);
});

test("비밀번호를 5번 틀리면 30분 동안 맞는 비밀번호도 막는다 (IP별)", async () => {
  for (let i = 1; i <= 4; i++) assert.equal((await login("wrong", "2.2.2.2")).status, 401);
  assert.equal((await login("wrong", "2.2.2.2")).status, 429);
  assert.equal((await login("test-password-1", "2.2.2.2")).status, 429);
  assert.equal((await login("test-password-1", "3.3.3.3")).status, 200);
});

test("ADMIN_USERS로 여러 관리자를 두고, 변경 기록에 이름이 남는다 (8자 미만 비밀번호는 무시)", async () => {
  const r = await login("minji-password");
  assert.equal(r.json.user, "민지");
  assert.equal((await login("123", "4.4.4.4")).status, 401);
  await call("menus", { method: "POST", headers: auth(r.json.token), body: { n: "테스트국밥", c: ["한식"] } });
  const h = await call("history", { headers: auth(r.json.token) });
  assert.equal(h.json.items[0].by, "민지");
  assert.equal(h.json.items[0].op, "add");
});

test("변경 기록으로 수정을 되돌릴 수 있다", async () => {
  const tok = (await login()).json.token;
  const z = (await call("menus")).json.menus.find((m) => m.n === "짜장면");
  await call("menus", { method: "POST", headers: auth(tok), body: { ...z, a: ["egg"] } });
  const h = (await call("history", { headers: auth(tok) })).json.items[0];
  const r = await call("history", { method: "POST", headers: auth(tok), body: { h: h.h } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.menus.find((m) => m.id === z.id).a, z.a);
});

test("JSON 가져오기는 하나라도 틀리면 아무것도 바꾸지 않고, 맞으면 직전 상태를 백업한다", async () => {
  const tok = (await login()).json.token;
  await call("menus", { method: "POST", headers: auth(tok), body: { n: "테스트국밥", c: ["한식"] } });
  const bad = await call("backup", { method: "POST", headers: auth(tok), body: { action: "import", menus: [{ n: "a", c: ["한식"] }, { n: "", c: [] }] } });
  assert.equal(bad.status, 400);
  assert.ok((await call("menus")).json.menus.length > 200);
  const good = await call("backup", { method: "POST", headers: auth(tok), body: { action: "import", menus: [{ n: "국밥", c: ["한식"] }, { n: "라면", c: ["분식"] }] } });
  assert.equal(good.status, 200);
  assert.equal(good.json.menus.length, 2);
  const label = good.json.backups.find((b) => b.label.startsWith("JSON 가져오기 전")).label;
  const back = await call("backup", { method: "POST", headers: auth(tok), body: { action: "restore", label } });
  assert.ok(back.json.menus.some((m) => m.n === "테스트국밥"));
});

test("자동 백업은 하루 한 번만 만든다", async () => {
  const tok = (await login()).json.token;
  assert.equal((await call("backup")).json.skipped, true); // 아직 기본 메뉴 그대로
  await call("menus", { method: "POST", headers: auth(tok), body: { n: "테스트국밥", c: ["한식"] } });
  assert.equal((await call("backup")).json.ok, true);
  assert.equal((await call("backup")).json.skipped, true);
});

test("문의: IP당 1분 1번, 전체 하루 100개, 안 읽은 문의로 가득 차면 새 문의를 막는다", async () => {
  const send = (ip, text = "hi") => call("inquiry", { method: "POST", headers: { "x-real-ip": ip }, body: { text } });
  assert.equal((await send("5.5.5.1")).status, 200);
  assert.equal((await send("5.5.5.1")).status, 429);
  assert.equal((await call("inquiry", { method: "POST", body: { text: "spam", website: "x" } })).json.ok, true);
  for (let i = 2; i <= 100; i++) await send("6.6." + i);
  assert.equal((await send("7.7.7.7")).status, 429);
  // 가득 찬 문의함
  reset();
  const now = Date.now(), fields = {};
  for (let i = 0; i < 500; i++) fields["q" + i] = JSON.stringify({ t: now - i, type: "etc", text: "x", read: false });
  S.inquiries = fields;
  assert.equal((await send("8.8.8.8")).status, 503);
  S.inquiries.q499 = JSON.stringify({ t: now - 499, type: "etc", text: "x", read: true });
  assert.equal((await send("8.8.8.9")).status, 200);
  assert.equal(Object.keys(S.inquiries).length, 500);
  assert.ok(!S.inquiries.q499);
});

test("오류 기록: 아무나 보낼 수 있지만 IP당 시간당 5개, 보기는 관리자만", async () => {
  for (let i = 0; i < 7; i++) await call("errors", { method: "POST", headers: { "user-agent": "Mozilla/5.0 (iPhone) Version/18 Safari" }, body: { msg: "e" + i } });
  assert.equal((await call("errors")).status, 401);
  const tok = (await login()).json.token;
  const r = await call("errors", { headers: auth(tok) });
  assert.equal(r.json.items.length, 5);
  assert.equal(r.json.items[0].ua, "Safari 18 / iOS");
});
