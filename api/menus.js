const { db, list, save, remove, isAdmin } = require("../lib/store");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!db()) return res.status(503).json({ error: "저장소가 연결되지 않았어요." });
    if (req.method === "GET") return res.status(200).json(await list());
    if (!isAdmin(req)) return res.status(401).json({ error: "관리자만 편집할 수 있어요." });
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
