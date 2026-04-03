import type { FastifyInstance } from "fastify";
import type { AppContext } from "../server";

export function registerStatusRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/status", (_req: any, _reply: any) => {
    const balance = ctx.ledger.getBalance();
    const todayAds = ctx.ledger.getTodayCount();
    const lifetimeAds = ctx.ledger.getLifetimeCount();
    return {
      status: "active",
      balance,
      todayAds,
      todayLimit: ctx.config.maxAdsPerDay,
      lifetimeAds,
      optedIn: ctx.config.optIn,
    };
  });

  app.get("/health", (_req: any, _reply: any) => {
    return { status: "ok", uptime: process.uptime() };
  });
}
