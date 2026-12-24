const { db, adminCheck, history, restore, list } = require("../lib/store");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!db()) return res.status(503).json({ error: "저장소가 연결되지 않았어요." });
    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    if (req.method === "GET") return res.status(200).json({ items: await history() });
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      if (typeof body.h !== "string") return res.status(400).json({ error: "되돌릴 기록을 골라 주세요." });
      const r = await restore(body.h, a.user);
      if (r.error) return res.status(400).json(r);
      return res.status(200).json({ items: await history(), ...(await list()) });
    }
    return res.status(405).json({ error: "지원하지 않는 요청이에요." });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
