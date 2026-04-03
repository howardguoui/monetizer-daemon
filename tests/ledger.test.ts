import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { Ledger } from "../src/services/Ledger";

let ledger: Ledger;

beforeEach(() => {
  ledger = new Ledger(":memory:");
});

afterEach(() => {
  ledger.close();
});

describe("Ledger.getBalance", () => {
  it("returns 0 when no rewards exist", () => {
    expect(ledger.getBalance()).toBe(0);
  });

  it("sums all reward amounts", () => {
    ledger.addReward({
      adId: "ad1",
      amount: 0.025,
      eCPM: 20,
      networkId: "applixir",
      userId: "u1",
      sessionId: "s1",
      timestamp: new Date().toISOString(),
    });
    ledger.addReward({
      adId: "ad2",
      amount: 0.025,
      eCPM: 20,
      networkId: "applixir",
      userId: "u1",
      sessionId: "s1",
      timestamp: new Date().toISOString(),
    });
    expect(ledger.getBalance()).toBeCloseTo(0.05, 4);
  });
});

describe("Ledger.addReward", () => {
  it("inserts a reward and returns it", () => {
    const ts = new Date().toISOString();
    const result = ledger.addReward({
      adId: "ad1",
      amount: 0.025,
      eCPM: 20,
      networkId: "applixir",
      userId: "u1",
      sessionId: "s1",
      timestamp: ts,
    });
    expect(result.adId).toBe("ad1");
    expect(result.amount).toBe(0.025);
  });

  it("throws on duplicate dedupKey", () => {
    const ts = new Date().toISOString();
    const payload = {
      adId: "ad1",
      amount: 0.025,
      eCPM: 20,
      networkId: "applixir",
      userId: "u1",
      sessionId: "s1",
      timestamp: ts,
    };
    ledger.addReward(payload);
    expect(() => ledger.addReward(payload)).toThrow();
  });
});

describe("Ledger.getTodayCount", () => {
  it("returns 0 initially", () => {
    expect(ledger.getTodayCount()).toBe(0);
  });

  it("increments after addReward", () => {
    ledger.addReward({
      adId: "ad1",
      amount: 0.025,
      eCPM: 20,
      networkId: "applixir",
      userId: "u1",
      sessionId: "s1",
      timestamp: new Date().toISOString(),
    });
    expect(ledger.getTodayCount()).toBe(1);
  });
});

describe("Ledger.getRecentRewards", () => {
  it("returns empty array when none exist", () => {
    expect(ledger.getRecentRewards(10)).toEqual([]);
  });

  it("returns rewards in descending order, capped at limit", () => {
    for (let i = 0; i < 5; i++) {
      ledger.addReward({
        adId: `ad${i}`,
        amount: 0.025,
        eCPM: 20,
        networkId: "applixir",
        userId: "u1",
        sessionId: "s1",
        timestamp: new Date().toISOString(),
      });
    }
    const result = ledger.getRecentRewards(3);
    expect(result.length).toBe(3);
    expect(result[0].adId).toBe("ad4");
  });
});

describe("Ledger.getConfigValue / setConfigValue", () => {
  it("stores and retrieves string values", () => {
    ledger.setConfigValue("zoneId", "zone-123");
    expect(ledger.getConfigValue("zoneId")).toBe("zone-123");
  });

  it("returns null for missing keys", () => {
    expect(ledger.getConfigValue("missing")).toBeNull();
  });
});
