import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { AdScheduler, type SchedulerConfig } from "../src/services/AdScheduler";
import { SessionManager } from "../src/services/SessionManager";
import { Ledger } from "../src/services/Ledger";

const CFG: SchedulerConfig = {
  minWaitMs: 12000,
  cooldownMs: 300000,
  maxAdsPerDay: 5,
  maxAdsPerSession: 8,
  optIn: true,
};

let ledger: Ledger;
let sessions: SessionManager;
let scheduler: AdScheduler;

beforeEach(() => {
  ledger = new Ledger(":memory:");
  sessions = new SessionManager();
  scheduler = new AdScheduler(CFG, ledger, sessions);
});

afterEach(() => ledger.close());

describe("AdScheduler.shouldShowAd", () => {
  it("returns true when all conditions met", () => {
    sessions.onToolStart("bash", "s1", Date.now() - 15000);
    expect(scheduler.shouldShowAd("s1", 15000)).toBe(true);
  });

  it("returns false when duration < minWaitMs", () => {
    sessions.onToolStart("bash", "s1", Date.now() - 5000);
    expect(scheduler.shouldShowAd("s1", 5000)).toBe(false);
  });

  it("returns false when optIn is false", () => {
    const noOptIn = new AdScheduler({ ...CFG, optIn: false }, ledger, sessions);
    sessions.onToolStart("bash", "s1", Date.now() - 15000);
    expect(noOptIn.shouldShowAd("s1", 15000)).toBe(false);
  });

  it("returns false when session ad count >= maxAdsPerSession", () => {
    sessions.onToolStart("bash", "s1", Date.now() - 15000);
    for (let i = 0; i < 8; i++) sessions.incrementAdCount("s1");
    expect(scheduler.shouldShowAd("s1", 15000)).toBe(false);
  });

  it("returns false when daily cap reached", () => {
    sessions.onToolStart("bash", "s1", Date.now() - 15000);
    const ts = new Date().toISOString();
    for (let i = 0; i < 5; i++) {
      ledger.addReward({ adId: `ad${i}`, amount: 0.025, eCPM: 20, networkId: "applixir", userId: "u1", sessionId: "s1", timestamp: ts });
    }
    expect(scheduler.shouldShowAd("s1", 15000)).toBe(false);
  });

  it("returns false within cooldown window", () => {
    sessions.onToolStart("bash", "s1", Date.now() - 15000);
    sessions.incrementAdCount("s1"); // sets lastAdTime = now
    expect(scheduler.shouldShowAd("s1", 15000)).toBe(false);
  });
});
