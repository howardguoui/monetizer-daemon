import { buildApp } from "./src/server.ts";
import { Ledger } from "./src/services/Ledger.ts";
import { SessionManager } from "./src/services/SessionManager.ts";
import { AdScheduler } from "./src/services/AdScheduler.ts";
import { loadConfig } from "./src/config.ts";

const config = { ...loadConfig(), optIn: true };
const ledger = new Ledger(":memory:");
const sessions = new SessionManager();
const scheduler = new AdScheduler(
  { minWaitMs: 12000, cooldownMs: 300000, maxAdsPerDay: 5, maxAdsPerSession: 8, optIn: true },
  ledger,
  sessions
);
const ctx = { config, ledger, sessions, scheduler };
const app = buildApp(ctx);

try {
  const res = await app.inject({
    method: "POST",
    url: "/reward",
    payload: {
      adId: "ad_test_1",
      eCPM: 20,
      rewardAmount: 0.025,
      userId: "user-1",
      networkId: "applixir",
      timestamp: new Date().toISOString(),
      sessionId: "s1",
      adDurationMs: 15000,
    },
  });
  console.log("Status:", res.statusCode);
  console.log("Body:", res.body);
} catch (err) {
  console.error("Error:", err);
}
