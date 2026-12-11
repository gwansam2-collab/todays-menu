const { isAdmin } = require("../lib/store");

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST만 받아요." });
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: "ADMIN_PASSWORD가 설정되지 않았어요." });
  return isAdmin(req) ? res.status(200).json({ ok: true }) : res.status(401).json({ error: "비밀번호가 맞지 않아요." });
};
