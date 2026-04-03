import type { FastifyInstance } from "fastify";
import type { AppContext } from "../server";
import { eventBus } from "../eventBus";
import open from "open";

export function registerHookRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post(
    "/hook/tool-start",
    (req: any, reply: any) => {
      const { tool, sessionId, timestamp } = req.body;
      ctx.sessions.onToolStart(tool, sessionId, timestamp);
      eventBus.publish({ event: "tool_start", tool, sessionId, timestamp });
      reply.send({ ok: true });
    }
  );

  app.post(
    "/hook/tool-complete",
    (req: any, reply: any) => {
      const { tool, duration, sessionId, timestamp, success } = req.body;
      ctx.sessions.onToolComplete(tool, sessionId, duration, timestamp);
      eventBus.publish({ event: "tool_complete", tool, duration, sessionId, timestamp, success });

      const adScheduled = ctx.scheduler.shouldShowAd(sessionId, duration);
      if (adScheduled) {
        ctx.sessions.incrementAdCount(sessionId);
        const adUrl = `${ctx.config.daemonUrl}/ad?session=${sessionId}`;
        if (ctx.config.autoOpenBrowser) {
          open(adUrl).catch(() => {});
        }
      }

      reply.send({ ok: true, adScheduled });
    }
  );

  app.post(
    "/hook/tool-cancelled",
    (req: any, reply: any) => {
      const { sessionId } = req.body;
      ctx.sessions.onToolCancelled(sessionId);
      eventBus.publish({ event: "tool_cancelled", sessionId, timestamp: Date.now() });
      reply.send({ ok: true });
    }
  );
}
