import type { FastifyInstance } from "fastify";
import type { AppContext } from "../server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function readHtml(name: string): string {
  return readFileSync(join(import.meta.dir, "../../web", name), "utf-8");
}

export function registerUiRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/ad", async (req, reply) => {
    const html = readHtml("ad.html")
      .replace("{{ZONE_ID}}", ctx.config.appLixirZoneId)
      .replace("{{USER_ID}}", ctx.config.userId)
      .replace("{{DAEMON_URL}}", ctx.config.daemonUrl);
    return reply.type("text/html").send(html);
  });

  app.get("/dashboard", async (_req, reply) => {
    const balance = ctx.ledger.getBalance();
    const todayAds = ctx.ledger.getTodayCount();
    const lifetimeAds = ctx.ledger.getLifetimeCount();
    const recentRewards = ctx.ledger.getRecentRewards(10);
    const html = readHtml("dashboard.html")
      .replace("{{BALANCE}}", balance.toFixed(3))
      .replace("{{TODAY_ADS}}", String(todayAds))
      .replace("{{TODAY_LIMIT}}", String(ctx.config.maxAdsPerDay))
      .replace("{{LIFETIME_ADS}}", String(lifetimeAds))
      .replace("{{DAEMON_URL}}", ctx.config.daemonUrl)
      .replace("{{RECENT_REWARDS_JSON}}", JSON.stringify(recentRewards));
    return reply.type("text/html").send(html);
  });

  app.get("/setup", async (_req, reply) => {
    const html = readHtml("setup.html")
      .replace("{{ZONE_ID}}", ctx.config.appLixirZoneId)
      .replace("{{DAEMON_URL}}", ctx.config.daemonUrl);
    return reply.type("text/html").send(html);
  });

  app.post<{ Body: { zoneId?: string; optIn?: boolean } }>("/config", async (req, reply) => {
    const { zoneId, optIn } = req.body;
    if (zoneId !== undefined) ctx.config.appLixirZoneId = zoneId;
    if (optIn !== undefined) {
      ctx.config.optIn = optIn;
      ctx.scheduler.updateConfig({ optIn });
    }
    const { saveConfig } = await import("../config");
    saveConfig(ctx.config);
    return reply.send({ ok: true });
  });
}
