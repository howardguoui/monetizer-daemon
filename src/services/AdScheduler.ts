import type { Ledger } from "./Ledger";
import type { SessionManager } from "./SessionManager";

export interface SchedulerConfig {
  minWaitMs: number;
  cooldownMs: number;
  maxAdsPerDay: number;
  maxAdsPerSession: number;
  optIn: boolean;
}

export class AdScheduler {
  constructor(
    private config: SchedulerConfig,
    private ledger: Ledger,
    private sessions: SessionManager
  ) {}

  updateConfig(config: Partial<SchedulerConfig>): void {
    Object.assign(this.config, config);
  }

  shouldShowAd(sessionId: string, duration: number): boolean {
    if (!this.config.optIn) return false;
    if (duration < this.config.minWaitMs) return false;

    const session = this.sessions.getSession(sessionId);

    if (session && session.sessionAdCount >= this.config.maxAdsPerSession) return false;
    if (session && session.lastAdTime > 0 && Date.now() - session.lastAdTime < this.config.cooldownMs) return false;
    if (this.ledger.getTodayCount() >= this.config.maxAdsPerDay) return false;

    return true;
  }
}
