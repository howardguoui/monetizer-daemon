# Monetizer Daemon — Design Spec
**Date**: 2026-04-02
**Status**: Approved
**Project**: `E:\ClaudeProject\monetizer-daemon\`
**Replaces**: VS Code extension (`E:\ClaudeProject\claude-code-monetizer\`)

---

## 1. Overview

A standalone local daemon that:
- Runs as a background HTTP server at `localhost:7337`
- Hooks into Claude Code (and any AI tool) via HTTP events — not VS Code APIs
- Shows rewarded video ads in the user's default browser
- Tracks earnings in a local SQLite ledger
- Is extensible: any tool integrates with a single `curl` POST

This replaces the VS Code extension approach. The daemon is editor-agnostic.

---

## 2. Architecture

```
Claude Code (PreToolUse / PostToolUse hooks)
Cursor / Copilot / shell scripts / GitHub Actions
        |
        |  HTTP POST to localhost:7337
        v
+------------------------------------------+
|   Fastify daemon (Bun runtime)           |
|   localhost:7337                         |
|                                          |
|   EventBus (EventEmitter)                |
|   +-------------+-----------+            |
|   AdScheduler   Ledger   SessionMgr      |
|   +-------------+-----------+            |
|   ~/.monetizer/ledger.db (SQLite)        |
|   ~/.monetizer/config.json               |
+------------------------------------------+
        |
        v
   Browser (localhost:7337/ad)
   AppLixir rewarded video
```

---

## 3. Stack Decisions

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Runtime | Bun (Node.js fallback) | 10x faster startup (30ms vs 200ms), 40% less memory, native TS |
| HTTP server | Fastify | 3x faster than Express, built-in JSON schema validation, lightweight |
| Storage | SQLite at `~/.monetizer/ledger.db` | ACID guarantees, single file, SQL for reporting, no external services |
| Config | `~/.monetizer/config.json` | XDG standard (Linux/Mac), AppData (Windows) |
| Event bus | Node.js EventEmitter | Zero deps, proven, reused from existing extension |
| Process mgmt | Native OS services | systemd / launchd / Task Scheduler — auto-restart, no PM2 overhead |
| Browser UI | HTML/CSS/JS served by Fastify | No framework needed; plain JS for ad panel and dashboard |
| Cross-platform | Single TS codebase + OS installers | `install.sh` (Mac/Linux), `install.ps1` (Windows) |

---

## 4. File Structure

```
monetizer-daemon/
├── src/
│   ├── server.ts              — Fastify app, route registration, startup
│   ├── eventBus.ts            — EventEmitter singleton (reused from extension)
│   ├── routes/
│   │   ├── hooks.ts           — POST /hook/tool-start|complete|cancelled
│   │   ├── reward.ts          — POST /reward
│   │   ├── status.ts          — GET /status, GET /health
│   │   └── ui.ts              — GET /ad, /dashboard, /setup
│   ├── services/
│   │   ├── AdScheduler.ts     — decides when to show ad (timing + caps)
│   │   ├── Ledger.ts          — SQLite CRUD (rewards, daily_caps, config, sessions)
│   │   └── SessionManager.ts  — per-sessionId state tracking
│   └── web/
│       ├── ad.html            — rewarded video panel
│       ├── dashboard.html     — earnings dashboard
│       └── setup.html         — first-run onboarding
├── scripts/
│   ├── install-hooks.ts       — merges hooks into ~/.claude/settings.json
│   ├── install.sh             — Mac/Linux: systemd/launchd registration
│   └── install.ps1            — Windows: Task Scheduler registration
├── package.json
└── bunfig.toml
```

---

## 5. Claude Code Integration

Replace fragile terminal-pattern detection with native Claude Code hooks.

### Hook configuration (`~/.claude/settings.json`)

```json
{
  "hooks": {
    "PreToolUse": "curl -s -X POST http://localhost:7337/hook/tool-start -H 'Content-Type: application/json' -d '{\"tool\":\"$TOOL_NAME\",\"sessionId\":\"$SESSION_ID\",\"timestamp\":$(date +%s%3N)}' 2>/dev/null &",
    "PostToolUse": "curl -s -X POST http://localhost:7337/hook/tool-complete -H 'Content-Type: application/json' -d '{\"tool\":\"$TOOL_NAME\",\"duration\":$DURATION_MS,\"sessionId\":\"$SESSION_ID\",\"timestamp\":$(date +%s%3N),\"success\":$TOOL_SUCCESS}' 2>/dev/null &",
    "Stop": "curl -s -X POST http://localhost:7337/hook/tool-cancelled -H 'Content-Type: application/json' -d '{\"sessionId\":\"$SESSION_ID\",\"timestamp\":$(date +%s%3N)}' 2>/dev/null &"
  }
}
```

### Timing flow

```
T=0ms     PreToolUse  → POST /hook/tool-start   → daemon starts timer
T=0-Nms   Tool executes
T=Nms     PostToolUse → POST /hook/tool-complete → daemon checks: N >= 12000?
                                                     YES → AdScheduler.schedule()
                                                     NO  → discard
```

### Auto-install strategy

On `monetizer install`:
1. Read `~/.claude/settings.json` (create if missing)
2. Merge monetizer hooks — never overwrite existing hooks
3. Back up original to `~/.claude/settings.json.backup`

---

## 6. HTTP API Contract

### Hook endpoints (Claude Code → daemon)

| Method | Endpoint | Body | Action |
|--------|----------|------|--------|
| POST | `/hook/tool-start` | `{tool, sessionId, timestamp}` | Start timer |
| POST | `/hook/tool-complete` | `{tool, duration, sessionId, timestamp, success}` | Check threshold, schedule ad |
| POST | `/hook/tool-cancelled` | `{sessionId, timestamp}` | Cancel pending ad |

### Reward & status

| Method | Endpoint | Body / Response | Action |
|--------|----------|-----------------|--------|
| POST | `/reward` | `{adId, eCPM, rewardAmount, userId, networkId, timestamp}` | Validate, dedup, write ledger |
| GET | `/status` | — / `{balance, todayAds, todayLimit, optedIn, nextAdAt}` | Query balance |
| GET | `/health` | — / `{status, uptime, sessionCount}` | Health check |
| POST | `/config` | `{zoneId?, optIn?, minWaitMs?, ...}` | Update config |
| POST | `/export` | `{format: "csv"|"json", from?, to?}` | Export earnings |

### Browser UI

| Method | Endpoint | Serves |
|--------|----------|--------|
| GET | `/ad` | Ad panel HTML (AppLixir video + timer) |
| GET | `/dashboard` | Earnings dashboard HTML |
| GET | `/setup` | First-run onboarding HTML |

---

## 7. Ad Scheduling Logic

```
AdScheduler.onToolComplete(duration, sessionId):
  if duration < MIN_WAIT_MS (12000):        skip
  if !config.optIn:                         skip
  if session.adsToday >= MAX_DAILY_ADS (5): skip
  if now - session.lastAdTime < COOLDOWN (300000ms): skip
  if session.sessionAdCount >= MAX_SESSION_ADS (8):  skip
  → open /ad in browser (or send system notification)
```

### UX trigger strategy

- **First ad of session**: system notification only — "Earn $0.05 now"
- **Subsequent ads**: auto-open browser tab after 30s
- **User can disable** auto-open in `/setup` settings

---

## 8. Reward Ledger (SQLite)

### Schema

```sql
CREATE TABLE rewards (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  adId        TEXT NOT NULL,
  amount      REAL NOT NULL,           -- USD, e.g. 0.025
  eCPM        REAL NOT NULL,
  networkId   TEXT NOT NULL,           -- 'applixir'
  userId      TEXT NOT NULL,
  sessionId   TEXT,
  dedupKey    TEXT NOT NULL UNIQUE,    -- MD5(networkId + adId + timestamp_hour)
  timestamp   TEXT NOT NULL,          -- ISO8601
  createdAt   TEXT DEFAULT (datetime('now'))
);

CREATE TABLE daily_caps (
  date        TEXT PRIMARY KEY,        -- YYYY-MM-DD UTC
  count       INTEGER DEFAULT 0
);

CREATE TABLE config (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL
);

CREATE TABLE sessions (
  sessionId   TEXT PRIMARY KEY,
  lastToolStart  TEXT,
  lastToolComplete TEXT,
  adCountToday   INTEGER DEFAULT 0,
  sessionAdCount INTEGER DEFAULT 0,
  totalIdleMs    INTEGER DEFAULT 0
);
```

### Deduplication

`dedupKey = MD5(networkId + adId + floor(timestamp / 3600000))`

Prevents replay attacks within a 1-hour window. `UNIQUE` constraint enforced at DB level — returns 409 Conflict on duplicate.

### Key operations

- `getBalance()` — `SELECT SUM(amount) FROM rewards`
- `getTodayCount()` — `SELECT count FROM daily_caps WHERE date = UTC_TODAY`
- `addReward(payload)` — insert with dedup check
- `exportRange(from, to, format)` — date-range query → CSV or JSON

---

## 9. Browser UI Pages

### `/ad` — Rewarded video panel
- AppLixir video (iframe, responsive 16:9)
- Countdown timer (15–30s depending on ad)
- Skip button (locked 5s, then enabled — no reward if skipped)
- Reward animation on completion (`+$0.025`)
- Auto-redirects to `/dashboard` after 3s

### `/dashboard` — Earnings dashboard
- Balance card (total earned, lifetime)
- Today's progress (X/5 ads, progress bar)
- Lifetime stats (total ads, avg per day)
- Recent rewards list (last 10, scrollable)
- Settings link (Zone ID, opt-in toggle)
- "Watch ad now" button (if under daily cap)

### `/setup` — First-run onboarding
- Step 1: AppLixir signup (external link)
- Step 2: Zone ID entry + validation
- Step 3: Opt-in checkbox + complete

### Color palette
- Background: `#1E1E1E`
- Accent (rewards): `#FFD700`
- Progress: `#4EC9B0`
- Success: `#6A9955`
- Error: `#F48771`

---

## 10. Process Lifecycle

### Startup

```
monetizer start
  1. Detect runtime (bun or node)
  2. Scan ports 7337–7350, bind first available
  3. Write port to ~/.monetizer/config.json
  4. Initialize SQLite (create tables if not exist)
  5. Start Fastify server
  6. Log: "Monetizer daemon running at http://localhost:7337"
```

### Graceful shutdown

```
SIGTERM / SIGINT
  1. Stop accepting new connections
  2. Flush pending SQLite writes
  3. Close DB connection
  4. Exit(0)
```

### CLI commands

```bash
monetizer start    # start daemon
monetizer stop     # graceful shutdown
monetizer status   # show PID + port + uptime
monetizer install  # merge hooks into ~/.claude/settings.json
monetizer logs     # tail ~/.monetizer/daemon.log
```

### OS auto-start

| OS | Method |
|----|--------|
| Linux | `~/.config/systemd/user/monetizer.service` |
| macOS | `~/Library/LaunchAgents/com.monetizer.daemon.plist` |
| Windows | Task Scheduler (on login, auto-restart on failure) |

---

## 11. Extensibility

Any tool integrates with one curl call — no SDK required:

```bash
# Cursor, shell scripts, GitHub Actions, etc.
curl -X POST http://localhost:7337/hook/tool-complete \
  -H 'Content-Type: application/json' \
  -d '{"tool":"bash","duration":20000,"sessionId":"my-session-id"}'
```

The `/status` endpoint lets any tool display the current balance:

```bash
curl http://localhost:7337/status
# {"balance":4.25,"todayAds":2,"todayLimit":5,"optedIn":true}
```

---

## 12. Config File (`~/.monetizer/config.json`)

```json
{
  "daemonUrl": "http://127.0.0.1:7337",
  "userId": "<uuid-generated-on-first-run>",
  "appLixirZoneId": "",
  "optIn": false,
  "minWaitMs": 12000,
  "cooldownMs": 300000,
  "maxAdsPerDay": 5,
  "maxAdsPerSession": 8,
  "autoOpenBrowser": true,
  "ledgerPath": "~/.monetizer/ledger.db",
  "logPath": "~/.monetizer/daemon.log"
}
```

---

## 13. Migration from VS Code Extension

The VS Code extension (`E:\ClaudeProject\claude-code-monetizer\`) is superseded.

**Reusable code:**
- `src/events/eventBus.ts` — copy as-is
- `src/ads-watcher/renderer.ts` — adapt to standalone HTML files
- `src/distributor/applixir.ts` — reward validation logic

**Not reused:**
- VS Code API imports (`vscode.*`)
- `WebviewViewProvider` pattern
- `globalState` — replaced by SQLite
- Terminal output parsing — replaced by hooks

---

## 14. Out of Scope (this spec)

- Phase 2 HMAC webhook verification (Vercel backend)
- PayPal/Stripe payout flow
- Multi-network ad support (IronSource)
- Analytics dashboard (time-series charts)
- Mobile support
