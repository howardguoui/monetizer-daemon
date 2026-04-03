import type { FastifyInstance } from "fastify";
import type { AppContext } from "../server";

interface RewardBody {
  adId: string;
  eCPM: number;
  rewardAmount: number;
  userId: string;
  networkId: string;
  timestamp: string;
  sessionId: string;
  adDurationMs: number;
}

export function registerRewardRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post<{ Body: RewardBody }>("/reward", (req: any, reply: any) => {
    const { adId, eCPM, rewardAmount, userId, networkId, timestamp, sessionId, adDurationMs } = req.body;

    // Validation
    if (
      !adId ||
      rewardAmount <= 0 ||
      rewardAmount > 0.10 ||
      !isFinite(eCPM) ||
      eCPM < 0 ||
      adDurationMs < 5000 ||
      networkId !== "applixir"
    ) {
      reply.status(400);
      reply.send({ error: "Invalid reward payload" });
      return;
    }

    const ageMs = Date.now() - new Date(timestamp).getTime();
    if (ageMs > 120_000) {
      reply.status(400);
      reply.send({ error: "Stale reward rejected" });
      return;
    }

    try {
      ctx.ledger.addReward({ adId, amount: rewardAmount, eCPM, networkId, userId, sessionId, timestamp });
    } catch {
      reply.status(409);
      reply.send({ error: "Duplicate reward" });
      return;
    }

    const balance = ctx.ledger.getBalance();
    reply.send({ ok: true, balance });
  });
}
