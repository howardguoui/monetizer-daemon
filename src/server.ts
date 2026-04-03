import Fastify, { type FastifyInstance } from "fastify";
import staticPlugin from "@fastify/static";
import { join } from "node:path";
import { loadConfig, saveConfig, type MonetConfig } from "./config";
import { Ledger } from "./services/Ledger";
import { SessionManager } from "./services/SessionManager";
import { AdScheduler } from "./services/AdScheduler";
import { eventBus } from "./eventBus";
import { registerHookRoutes } from "./routes/hooks";
import { registerRewardRoutes } from "./routes/reward";
import { registerStatusRoutes } from "./routes/status";
import { registerUiRoutes } from "./routes/ui";

export interface AppContext {
  config: MonetConfig;
  ledger: Ledger;
  sessions: SessionManager;
  scheduler: AdScheduler;
}

export function buildApp(ctx: AppContext): FastifyInstance {
  const app = Fastify({ logger: false });

  app.register(staticPlugin, {
    root: join(import.meta.dir, "../web"),
    prefix: "/static/",
  });

  registerHookRoutes(app, ctx);
  registerRewardRoutes(app, ctx);
  registerStatusRoutes(app, ctx);
  registerUiRoutes(app, ctx);

  return app;
}

// Entry point when run directly
if (import.meta.main) {
  const config = loadConfig();
  const ledger = new Ledger(config.ledgerPath);
  const sessions = new SessionManager();
  const scheduler = new AdScheduler(
    {
      minWaitMs: config.minWaitMs,
      cooldownMs: config.cooldownMs,
      maxAdsPerDay: config.maxAdsPerDay,
      maxAdsPerSession: config.maxAdsPerSession,
      optIn: config.optIn,
    },
    ledger,
    sessions
  );

  const ctx: AppContext = { config, ledger, sessions, scheduler };
  const app = buildApp(ctx);

  // Scan ports 7337–7350
  let port = config.port;
  for (let attempt = 0; attempt < 14; attempt++) {
    try {
      await app.listen({ port, host: "127.0.0.1" });
      config.daemonUrl = `http://127.0.0.1:${port}`;
      config.port = port;
      saveConfig(config);
      console.log(`Monetizer daemon running at http://127.0.0.1:${port}`);
      break;
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === "EADDRINUSE") {
        port++;
        continue;
      }
      throw err;
    }
  }

  process.on("SIGTERM", async () => { await app.close(); ledger.close(); process.exit(0); });
  process.on("SIGINT",  async () => { await app.close(); ledger.close(); process.exit(0); });
}
