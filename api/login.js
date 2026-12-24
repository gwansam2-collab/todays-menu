const { adminCheck, makeToken } = require("../lib/store");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST만 받아요." });
  if (!process.env.ADMIN_PASSWORD && !process.env.ADMIN_USERS) return res.status(503).json({ error: "ADMIN_PASSWORD가 설정되지 않았어요." });
  try {
    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    // 비밀번호로 들어오면 새 토큰을 주고, 토큰으로 확인만 하러 오면 그대로 둔다
    return res.status(200).json(a.token ? { ok: true, user: a.user } : { ok: true, user: a.user, token: makeToken(a.user) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
