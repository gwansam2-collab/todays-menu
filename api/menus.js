const { db, list, save, remove, adminCheck } = require("../lib/store");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!db()) return res.status(503).json({ error: "저장소가 연결되지 않았어요." });
    if (req.method === "GET") return res.status(200).json(await list());
    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    let r;
    if (req.method === "POST") r = await save(body);
    else if (req.method === "DELETE") r = await remove(body.id || req.query.id);
    else return res.status(405).json({ error: "지원하지 않는 요청이에요." });
    if (r.error) return res.status(400).json(r);
    return res.status(200).json(await list());
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
