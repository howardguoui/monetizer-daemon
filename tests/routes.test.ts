import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { buildApp, type AppContext } from "../src/server";
import { Ledger } from "../src/services/Ledger";
import { SessionManager } from "../src/services/SessionManager";
import { AdScheduler } from "../src/services/AdScheduler";
import { loadConfig } from "../src/config";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const TEST_CFG_DIR = join(import.meta.dir, ".test-routes-config");

let ctx: AppContext;
let app: ReturnType<typeof buildApp>;
let server: any;

beforeEach(async () => {
  mkdirSync(TEST_CFG_DIR, { recursive: true });
  const config = { ...loadConfig(TEST_CFG_DIR), optIn: true };
  const ledger = new Ledger(":memory:");
  const sessions = new SessionManager();
  const scheduler = new AdScheduler(
    { minWaitMs: 12000, cooldownMs: 300000, maxAdsPerDay: 5, maxAdsPerSession: 8, optIn: true },
    ledger,
    sessions
  );
  ctx = { config, ledger, sessions, scheduler };
  app = buildApp(ctx);
  await app.listen({ port: 0 });
});

afterEach(async () => {
  await app.close();
  ctx.ledger.close();
  rmSync(TEST_CFG_DIR, { recursive: true, force: true });
});

describe("POST /hook/tool-start", () => {
  it("returns 200 and records session", async () => {
    const res = await fetch(`http://localhost:${(app.server.address() as any).port}/hook/tool-start`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool: "bash", sessionId: "s1", timestamp: Date.now() }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });
});

describe("POST /hook/tool-complete", () => {
  it("returns 200 with adScheduled=false for short duration", async () => {
    const port = (app.server.address() as any).port;
    const res = await fetch(`http://localhost:${port}/hook/tool-complete`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool: "bash", duration: 5000, sessionId: "s1", timestamp: Date.now(), success: true }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.adScheduled).toBe(false);
  });

  it("returns adScheduled=true for long duration when opted in", async () => {
    const port = (app.server.address() as any).port;
    await fetch(`http://localhost:${port}/hook/tool-start`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool: "bash", sessionId: "s1", timestamp: Date.now() }),
    });
    const res = await fetch(`http://localhost:${port}/hook/tool-complete`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool: "bash", duration: 15000, sessionId: "s1", timestamp: Date.now(), success: true }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.adScheduled).toBe(true);
  });
});

describe("POST /hook/tool-cancelled", () => {
  it("returns 200", async () => {
    const port = (app.server.address() as any).port;
    const res = await fetch(`http://localhost:${port}/hook/tool-cancelled`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: "s1", timestamp: Date.now() }),
    });
    expect(res.status).toBe(200);
  });
});
