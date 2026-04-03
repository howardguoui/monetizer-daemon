import { describe, it, expect, beforeEach } from "bun:test";
import { SessionManager } from "../src/services/SessionManager";

let mgr: SessionManager;

beforeEach(() => {
  mgr = new SessionManager();
});

describe("SessionManager.onToolStart", () => {
  it("creates a session entry", () => {
    mgr.onToolStart("bash", "session-1", Date.now());
    const s = mgr.getSession("session-1");
    expect(s).not.toBeNull();
    expect(s!.tool).toBe("bash");
  });
});

describe("SessionManager.onToolComplete", () => {
  it("returns duration from matched start", () => {
    const t = Date.now() - 15000;
    mgr.onToolStart("bash", "session-1", t);
    const duration = mgr.onToolComplete("bash", "session-1", 15000, Date.now());
    expect(duration).toBe(15000);
  });

  it("returns provided duration when no start recorded", () => {
    const duration = mgr.onToolComplete("bash", "no-start", 8000, Date.now());
    expect(duration).toBe(8000);
  });
});

describe("SessionManager.incrementAdCount", () => {
  it("increments ad count for session", () => {
    mgr.onToolStart("bash", "session-1", Date.now());
    mgr.incrementAdCount("session-1");
    mgr.incrementAdCount("session-1");
    expect(mgr.getSession("session-1")!.sessionAdCount).toBe(2);
  });
});

describe("SessionManager.getSession", () => {
  it("returns null for unknown sessionId", () => {
    expect(mgr.getSession("unknown")).toBeNull();
  });
});
