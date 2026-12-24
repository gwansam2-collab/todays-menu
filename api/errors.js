const crypto = require("crypto");
const { db, adminCheck } = require("../lib/store");

// 방문자 브라우저에서 난 오류를 최근 50개까지 모아 관리자 화면에서 본다
const KEY = "errors";
const MAX = 50;
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);
const clip = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");

function browser(ua) {
  ua = String(ua || "");
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "기타";
  const m = ua.match(/(Edg|SamsungBrowser|KAKAOTALK|NAVER|Whale|Firefox|Chrome|CriOS|Version)\/(\d+)/);
  const name = m ? { Edg: "Edge", Version: "Safari", CriOS: "Chrome", KAKAOTALK: "카카오톡", NAVER: "네이버앱" }[m[1]] || m[1] : "기타";
  return `${name}${m ? " " + m[2] : ""} / ${os}`;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const r = db();
    if (!r) return res.status(503).json({ error: "저장소가 연결되지 않았어요." });
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const msg = clip(body.msg, 300);
      if (!msg) return res.status(204).end();
      const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim();
      const day = new Date().toISOString().slice(0, 10);
      const who = crypto.createHash("sha256").update("err|" + day + "|" + ip).digest("hex").slice(0, 24);
      const mine = await r.incr("err:rl:" + who);
      if (mine === 1) await r.expire("err:rl:" + who, 3600);
      const allN = await r.incr("err:all:" + day);
      if (allN === 1) await r.expire("err:all:" + day, 86400 * 2);
      if (mine > 5 || allN > 300) return res.status(204).end();
      const e = { t: Date.now(), msg, src: clip(body.src, 120), line: Number(body.line) || 0, path: clip(body.path, 60), ua: browser(req.headers["user-agent"]) };
      await r.lpush(KEY, JSON.stringify(e));
      await r.ltrim(KEY, 0, MAX - 1);
      return res.status(204).end();
    }
    const a = await adminCheck(req);
    if (!a.ok) return res.status(a.status).json({ error: a.error });
    if (req.method === "DELETE") await r.del(KEY);
    else if (req.method !== "GET") return res.status(405).json({ error: "지원하지 않는 요청이에요." });
    return res.status(200).json({ items: ((await r.lrange(KEY, 0, MAX - 1)) || []).map(parse) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "서버에서 문제가 생겼어요." });
  }
};
