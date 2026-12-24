// 테스트용: 실제 Upstash 대신 메모리에서 도는 가짜 Redis를 끼워 넣고, API 핸들러를 직접 부른다
const path = require("path");

const S = {}; // hash
const KV = {}; // string, counter, list
const H = (k) => S[k] || (S[k] = {});
class FakeRedis {
  async hgetall(k) { const h = S[k]; return h && Object.keys(h).length ? { ...h } : null; }
  async hlen(k) { return Object.keys(H(k)).length; }
  async hset(k, f) { Object.assign(H(k), f); return 1; }
  async hdel(k, ...f) { f.forEach((x) => delete H(k)[x]); return f.length; }
  async get(k) { return KV[k] ?? null; }
  async set(k, v, o) { if (o && o.nx && k in KV) return null; KV[k] = v; return "OK"; }
  async del(k) { delete KV[k]; delete S[k]; return 1; }
  async incr(k) { KV[k] = (KV[k] || 0) + 1; return KV[k]; }
  async expire() { return 1; }
  async lpush(k, ...v) { const l = KV[k] || (KV[k] = []); l.unshift(...v.reverse()); return l.length; }
  async ltrim(k, a, b) { if (KV[k]) KV[k] = KV[k].slice(a, b + 1); return "OK"; }
  async lrange(k, a, b) { return (KV[k] || []).slice(a, b + 1); }
}
const mod = require.resolve("@upstash/redis", { paths: [path.join(__dirname, "..")] });
require.cache[mod] = { id: mod, filename: mod, loaded: true, exports: { Redis: FakeRedis } };

process.env.KV_REST_API_URL = "http://fake";
process.env.KV_REST_API_TOKEN = "fake";
process.env.ADMIN_PASSWORD = "test-password-1";
process.env.ADMIN_USERS = "민지:minji-password;짧음:123";

function reset() {
  for (const k of Object.keys(S)) delete S[k];
  for (const k of Object.keys(KV)) delete KV[k];
}

// Vercel 함수처럼 req/res를 흉내 내서 부른다
async function call(name, { method = "GET", headers = {}, body, query = {} } = {}) {
  const handler = require(path.join(__dirname, "..", "api", name));
  const req = { method, headers: { "x-real-ip": "1.1.1.1", ...headers }, body, query };
  let status = 200, json = null;
  const res = {
    headers: {},
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { status = c; return this; },
    json(o) { json = o; return this; },
    end() { return this; },
  };
  await handler(req, res);
  return { status, json, headers: res.headers };
}

module.exports = { call, reset, S, KV };
