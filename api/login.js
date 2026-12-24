const { adminCheck } = require("../lib/store");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST만 받아요." });
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: "ADMIN_PASSWORD가 설정되지 않았어요." });
  try {
    const a = await adminCheck(req);
    return a.ok ? res.status(200).json({ ok: true }) : res.status(a.status).json({ error: a.error });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
