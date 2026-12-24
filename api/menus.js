const { db, list, save, remove, adminCheck } = require("../lib/store");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!db()) return res.status(503).json({ error: "저장소가 연결되지 않았어요." });
    if (req.method === "GET") {
      // 일반 방문자는 Vercel CDN이 1분 동안 같은 응답을 나눠 쓴다 (그 뒤 5분까지는 옛 응답을 주면서 뒤에서 새로 받음).
      // 관리자 화면은 ?fresh= 를 붙여 항상 저장소에서 바로 읽는다.
      if (!req.query || !req.query.fresh) res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
      return res.status(200).json(await list());
    }
    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    let r;
    if (req.method === "POST") r = await save(body, { by: a.user });
    else if (req.method === "DELETE") r = await remove(body.id || req.query.id, { by: a.user });
    else return res.status(405).json({ error: "지원하지 않는 요청이에요." });
    if (r.error) return res.status(400).json(r);
    return res.status(200).json(await list());
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
