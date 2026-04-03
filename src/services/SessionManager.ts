export interface SessionState {
  sessionId: string;
  tool: string;
  toolStartTime: number;
  sessionAdCount: number;
  lastAdTime: number;
}

export class SessionManager {
  private sessions = new Map<string, SessionState>();

  onToolStart(tool: string, sessionId: string, timestamp: number): void {
    const existing = this.sessions.get(sessionId);
    this.sessions.set(sessionId, {
      sessionId,
      tool,
      toolStartTime: timestamp,
      sessionAdCount: existing?.sessionAdCount ?? 0,
      lastAdTime: existing?.lastAdTime ?? 0,
    });
  }

  onToolComplete(tool: string, sessionId: string, duration: number, _timestamp: number): number {
    const session = this.sessions.get(sessionId);
    if (!session) {
      this.sessions.set(sessionId, {
        sessionId,
        tool,
        toolStartTime: Date.now() - duration,
        sessionAdCount: 0,
        lastAdTime: 0,
      });
      return duration;
    }
    return duration;
  }

  onToolCancelled(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.toolStartTime = 0;
    }
  }

  incrementAdCount(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.sessionAdCount += 1;
      session.lastAdTime = Date.now();
    }
  }

  getSession(sessionId: string): SessionState | null {
    return this.sessions.get(sessionId) ?? null;
  }

  clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}
