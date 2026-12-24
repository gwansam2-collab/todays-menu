const { db, adminCheck, list, history, backups, backup, autoBackup, restoreBackup, importAll } = require("../lib/store");

const stamp = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!db()) return res.status(503).json({ error: "저장소가 연결되지 않았어요." });
    const q = req.query || {};
    // 하루 한 번 Vercel 크론이 부른다. 같은 날 두 번째부터는 아무것도 하지 않아서 누가 불러도 문제없다.
    if (req.method === "GET" && !q.list) return res.status(200).json(await autoBackup());
    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    if (req.method === "GET") return res.status(200).json({ backups: await backups() });
    if (req.method !== "POST") return res.status(405).json({ error: "지원하지 않는 요청이에요." });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    let r;
    if (body.action === "now") {
      r = await backup("수동 " + stamp(), a.user);
      if (r.skipped) r = { error: "기본 메뉴 그대로라 백업할 게 없거나, 방금 같은 이름으로 백업했어요." };
    } else if (body.action === "restore" && typeof body.label === "string") r = await restoreBackup(body.label, a.user);
    else if (body.action === "import") r = await importAll(body.menus, a.user);
    else return res.status(400).json({ error: "무엇을 할지 알 수 없어요." });
    if (r.error) return res.status(400).json(r);
    return res.status(200).json({ ...(await list()), backups: await backups(), items: await history() });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
