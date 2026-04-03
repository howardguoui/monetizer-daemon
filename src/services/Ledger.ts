import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";

export interface RewardPayload {
  adId: string;
  amount: number;
  eCPM: number;
  networkId: string;
  userId: string;
  sessionId: string;
  timestamp: string;
}

export interface RewardRow extends RewardPayload {
  id: number;
  dedupKey: string;
  createdAt: string;
}

export class Ledger {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path);
    this.db.exec("PRAGMA journal_mode=WAL;");
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS rewards (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        adId      TEXT NOT NULL,
        amount    REAL NOT NULL,
        eCPM      REAL NOT NULL,
        networkId TEXT NOT NULL,
        userId    TEXT NOT NULL,
        sessionId TEXT,
        dedupKey  TEXT NOT NULL UNIQUE,
        timestamp TEXT NOT NULL,
        createdAt TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS daily_caps (
        date  TEXT PRIMARY KEY,
        count INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS config (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }

  private makeDedupKey(
    networkId: string,
    adId: string,
    timestamp: string
  ): string {
    const hourBucket = Math.floor(
      new Date(timestamp).getTime() / 3_600_000
    );
    return createHash("md5")
      .update(`${networkId}:${adId}:${hourBucket}`)
      .digest("hex");
  }

  addReward(payload: RewardPayload): RewardRow {
    const dedupKey = this.makeDedupKey(
      payload.networkId,
      payload.adId,
      payload.timestamp
    );
    const stmt = this.db.prepare(`
      INSERT INTO rewards (adId, amount, eCPM, networkId, userId, sessionId, dedupKey, timestamp)
      VALUES ($adId, $amount, $eCPM, $networkId, $userId, $sessionId, $dedupKey, $timestamp)
      RETURNING *
    `);
    const row = stmt.get({
      $adId: payload.adId,
      $amount: payload.amount,
      $eCPM: payload.eCPM,
      $networkId: payload.networkId,
      $userId: payload.userId,
      $sessionId: payload.sessionId,
      $dedupKey: dedupKey,
      $timestamp: payload.timestamp,
    }) as RewardRow;

    // Increment daily cap
    const today = new Date().toISOString().slice(0, 10);
    this.db.exec(`
      INSERT INTO daily_caps (date, count) VALUES ('${today}', 1)
      ON CONFLICT(date) DO UPDATE SET count = count + 1
    `);

    return row;
  }

  getBalance(): number {
    const row = this.db.query(
      "SELECT COALESCE(SUM(amount), 0) AS total FROM rewards"
    ).get() as { total: number };
    return row.total;
  }

  getTodayCount(): number {
    const today = new Date().toISOString().slice(0, 10);
    const row = this.db.query(
      `SELECT count FROM daily_caps WHERE date = '${today}'`
    ).get() as { count: number } | null;
    return row?.count ?? 0;
  }

  getRecentRewards(limit: number): RewardRow[] {
    return this.db.query(
      `SELECT * FROM rewards ORDER BY id DESC LIMIT ${limit}`
    ).all() as RewardRow[];
  }

  getLifetimeCount(): number {
    const row = this.db.query("SELECT COUNT(*) AS total FROM rewards").get() as {
      total: number;
    };
    return row.total;
  }

  getConfigValue(key: string): string | null {
    const row = this.db.query(
      `SELECT value FROM config WHERE key = ?`
    ).get(key) as { value: string } | null;
    return row?.value ?? null;
  }

  setConfigValue(key: string, value: string): void {
    this.db.exec(
      `INSERT INTO config (key, value) VALUES ('${key}', '${value}') ON CONFLICT(key) DO UPDATE SET value = '${value}'`
    );
  }

  close(): void {
    this.db.close();
  }
}
