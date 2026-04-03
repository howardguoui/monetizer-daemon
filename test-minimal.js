const Fastify = require('fastify');

async function test() {
  const app = Fastify({ logger: false });
  
  app.post("/test", (req, reply) => {
    reply.send({ ok: true });
  });
  
  const res = await app.inject({
    method: "POST",
    url: "/test",
    headers: { "content-type": "application/json" },
    payload: { test: "value" }
  });
  
  console.log("Status:", res.statusCode);
  console.log("Body:", res.body);
}

test().catch(console.error);
