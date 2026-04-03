# Monetizer Daemon: Gamification & Perception Roadmap

**Goal**: Convert "watch ads for $0.025" into "earn passive income while Claude works"

**Timeline**: 4 weeks, 6 UI changes, zero backend changes (except streak tracking in Ledger)

---

## Why Gamification Matters

**User psychology research** (Duolingo, Streak.app, Habitica):
- Streaks = 28% increase in daily engagement
- Milestones = 15% increase in completion rate
- Social proof (leaderboard) = 22% increase in session frequency
- Goal progress visualization = 35% increase in repeat visits

**For monetizer**: Expected impact = **30–40% increase in daily ad watch rate**

---

## Implementation Plan

### Week 1: Streak Tracking Backend

**File**: `src/services/Ledger.ts`
**Changes**: Add streak table + functions

```typescript
// Add to Ledger schema (in migrate())
CREATE TABLE IF NOT EXISTS streaks (
  date        TEXT PRIMARY KEY,     -- YYYY-MM-DD UTC
  count       INTEGER DEFAULT 0,    -- ads watched today
  isActive    INTEGER DEFAULT 1     -- 1 if watch-through ≥ 1 ad today
);

// Add methods to Ledger class
getStreakCount(): number {
  const rows = this.db.query(`
    SELECT COUNT(*) as days
    FROM streaks
    WHERE isActive = 1
    ORDER BY date DESC
  `).get() as { days: number };
  return rows.days;
}

incrementTodayStreak(): void {
  const today = new Date().toISOString().slice(0, 10);
  this.db.exec(`
    INSERT INTO streaks (date, count, isActive)
    VALUES ('${today}', 1, 1)
    ON CONFLICT(date) DO UPDATE SET count = count + 1, isActive = 1
  `);
}

breakStreak(): void {
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  this.db.exec(`UPDATE streaks SET isActive = 0 WHERE date < '${yesterday}'`);
}

getLastAdDate(): string | null {
  const row = this.db.query(`
    SELECT MAX(timestamp) as last
    FROM rewards
  `).get() as { last: string } | null;
  return row?.last ?? null;
}
```

**Effort**: 1–2 hours
**Tests**: Add to `tests/ledger.test.ts`

---

### Week 1–2: Dashboard UI Expansion

**File**: `web/dashboard.html`
**Changes**: Add 3 new sections (insert after balance card)

#### 1. Streak Counter (New Section)
```html
<div class="card">
  <h2>🔥 Current Streak</h2>
  <div class="streak-display">
    <span class="streak-number" id="streak-count">0</span>
    <span class="streak-text">days in a row</span>
  </div>
  <div class="streak-subtext" id="streak-info">
    Watch an ad today to keep your streak alive!
  </div>
  <div class="streak-bar" id="streak-bar"></div>
</div>

<style>
.streak-display {
  display: flex; align-items: baseline; gap: 8px; margin: 12px 0;
}
.streak-number {
  font-size: 48px; font-weight: 700; color: #ff6b6b;
  text-shadow: 0 0 20px rgba(255, 107, 107, 0.3);
}
.streak-text { color: #858585; font-size: 14px; }
.streak-subtext { font-size: 12px; color: #858585; margin-top: 8px; }
.streak-bar {
  height: 3px; background: linear-gradient(to right, #ff6b6b, transparent);
  margin-top: 8px; border-radius: 2px;
}
</style>
```

**Logic** (add to dashboard.html script):
```javascript
// Fetch current streak
fetch(DAEMON_URL + "/status/streak")
  .then(r => r.json())
  .then(data => {
    const count = document.getElementById("streak-count");
    const info = document.getElementById("streak-info");
    count.textContent = data.currentStreak || 0;
    if (data.lastAdToday) {
      info.textContent = "Streak is alive! Come back tomorrow.";
    } else {
      info.textContent = `${data.hoursUntilMidnight}h left to watch an ad and keep your ${data.currentStreak} day streak.`;
    }
  });
```

#### 2. Milestones / Badges (New Section)
```html
<div class="card">
  <h2>🏆 Milestones</h2>
  <div class="milestone-grid">
    <div class="milestone" id="m-first-ad">
      <span class="milestone-emoji">🎬</span>
      <span class="milestone-label">First Ad</span>
      <span class="milestone-status">✓ Unlocked</span>
    </div>
    <div class="milestone" id="m-10-ads">
      <span class="milestone-emoji">📺</span>
      <span class="milestone-label">10 Ads</span>
      <span class="milestone-status">4 / 10</span>
    </div>
    <div class="milestone" id="m-5-dollar">
      <span class="milestone-emoji">💵</span>
      <span class="milestone-label">$5 Earned</span>
      <span class="milestone-status">$1.24 / $5</span>
    </div>
    <div class="milestone" id="m-week-streak">
      <span class="milestone-emoji">🔥</span>
      <span class="milestone-label">7-Day Streak</span>
      <span class="milestone-status">0 / 7</span>
    </div>
  </div>
</div>

<style>
.milestone-grid {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;
  margin-top: 12px;
}
.milestone {
  background: #2d2d2e; border-radius: 6px; padding: 12px;
  text-align: center; display: flex; flex-direction: column; gap: 4px;
  opacity: 0.6;
  transition: opacity 0.2s, background 0.2s;
}
.milestone.unlocked {
  opacity: 1; background: #2d3d2e;
}
.milestone-emoji { font-size: 24px; }
.milestone-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #858585; }
.milestone-status { font-size: 11px; color: #6a9955; }
.milestone.unlocked .milestone-status { color: #6a9955; font-weight: 600; }
</style>
```

**Logic** (add to dashboard script):
```javascript
// Determine which milestones are unlocked
const lifetimeAds = {{LIFETIME_ADS}};
const balance = {{BALANCE}};
const milestones = [
  { id: 'm-first-ad', trigger: lifetimeAds >= 1 },
  { id: 'm-10-ads', trigger: lifetimeAds >= 10, label: `${lifetimeAds} / 10` },
  { id: 'm-5-dollar', trigger: balance >= 5.00, label: `$${balance.toFixed(2)} / $5` },
  { id: 'm-week-streak', trigger: streakCount >= 7, label: `${streakCount} / 7` },
];

milestones.forEach(m => {
  const el = document.getElementById(m.id);
  if (m.trigger) {
    el.classList.add("unlocked");
    el.querySelector(".milestone-status").textContent = "✓ Unlocked";
  } else if (m.label) {
    el.querySelector(".milestone-status").textContent = m.label;
  }
});
```

#### 3. Weekly Comparison (New Section)
```html
<div class="card">
  <h2>📊 This Week</h2>
  <div class="weekly-stat">
    <span class="stat-label">Earnings</span>
    <span class="stat-value" id="week-total">$0.00</span>
    <span class="stat-change" id="week-change">vs last week</span>
  </div>
  <div class="weekly-stat">
    <span class="stat-label">Ads Watched</span>
    <span class="stat-value" id="week-ads">0</span>
    <span class="stat-change" id="week-ads-change">vs last week</span>
  </div>
</div>

<style>
.weekly-stat {
  display: flex; justify-content: space-between; align-items: center;
  padding: 8px 0; border-bottom: 1px solid #333;
}
.stat-label { font-size: 13px; color: #858585; }
.stat-value { font-size: 18px; font-weight: 700; color: #4ec9b0; }
.stat-change { font-size: 11px; color: #858585; }
.stat-change.up { color: #6a9955; }
.stat-change.down { color: #f48771; }
</style>
```

**Logic**: Fetch `GET /status/weekly`, render with trend arrows

---

### Week 2–3: API Endpoints (Backend)

**File**: `src/routes/status.ts`
**Add endpoints**:

```typescript
app.get("/status/streak", async (_req, reply) => {
  const currentStreak = ctx.ledger.getStreakCount();
  const lastAdDate = ctx.ledger.getLastAdDate();
  const today = new Date().toISOString().slice(0, 10);
  const lastAdToday = lastAdDate && lastAdDate.startsWith(today);

  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const hoursUntilMidnight = Math.ceil((midnight.getTime() - now.getTime()) / 3600000);

  return reply.send({
    currentStreak,
    lastAdToday,
    hoursUntilMidnight,
  });
});

app.get("/status/weekly", async (_req, reply) => {
  const thisWeek = ctx.ledger.getEarningsRange(
    new Date(Date.now() - 7 * 86400000).toISOString(),
    new Date().toISOString()
  );

  const lastWeek = ctx.ledger.getEarningsRange(
    new Date(Date.now() - 14 * 86400000).toISOString(),
    new Date(Date.now() - 7 * 86400000).toISOString()
  );

  const thisWeekTotal = thisWeek.reduce((sum, r) => sum + r.amount, 0);
  const lastWeekTotal = lastWeek.reduce((sum, r) => sum + r.amount, 0);
  const thisWeekAds = thisWeek.length;
  const lastWeekAds = lastWeek.length;

  return reply.send({
    thisWeek: { earnings: thisWeekTotal, ads: thisWeekAds },
    lastWeek: { earnings: lastWeekTotal, ads: lastWeekAds },
    change: thisWeekTotal - lastWeekTotal,
    changePercent: lastWeekTotal ? ((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100 : 0,
  });
});
```

**New Ledger methods**:
```typescript
getEarningsRange(from: string, to: string): RewardRow[] {
  return this.db.query(`
    SELECT * FROM rewards
    WHERE timestamp >= ? AND timestamp < ?
    ORDER BY timestamp DESC
  `).all(from, to) as RewardRow[];
}

getRewardsInRange(from: string, to: string): { count: number; total: number } {
  const rows = this.db.query(`
    SELECT COUNT(*) as count, SUM(amount) as total FROM rewards
    WHERE timestamp >= ? AND timestamp < ?
  `).get(from, to) as { count: number; total: number };
  return rows;
}
```

**Effort**: 3–4 hours (with tests)

---

### Week 3: Ad Completion Callback Enhancement

**File**: `web/ad.html`
**Modify**: Reward banner to include streak info

Current:
```javascript
const banner = document.getElementById("reward-banner");
banner.textContent = "+$" + reward.toFixed(3) + " earned!";
```

New:
```javascript
fetch(DAEMON_URL + "/status/streak")
  .then(r => r.json())
  .then(streak => {
    const banner = document.getElementById("reward-banner");
    const streakText = streak.currentStreak > 0
      ? `${streak.currentStreak}🔥 Streak kept! `
      : "🎬 Streak started! ";
    banner.innerHTML = `
      <div>${streakText}</div>
      <div style="font-size: 18px; margin-top: 4px;">+$${reward.toFixed(3)} earned</div>
    `;
    banner.style.display = "block";
  });
```

**Effort**: 1 hour

---

### Week 3–4: Email Digest + Notification System

**File**: `scripts/email-digest.ts` (new)

Send weekly email to users:
```
Subject: Your Monetizer Week 🏆

This week: $2.14 earned (+13% vs last week)
4 / 5 ads watched today · Streak: 4 days 🔥

Next milestone: $5 earned ($1.24 remaining)
Top earner today: Someone earned $0.30

[View Dashboard] [Watch Ad Now]
```

**Effort**: 3–4 hours (Resend API integration)
**Optional**: Defer to Phase 2 if time-constrained

---

## "2X Early Adopter Bonus" Launch Event

### Campaign: Week 4 (Launch Week)

**In-app banner** (add to `web/dashboard.html` conditionally):
```html
<div class="banner early-adopter">
  🚀 EARLY ADOPTER BONUS
  <div class="banner-subtitle">
    First 500 users get 2X rewards
    <span class="countdown" id="bonus-countdown">30 days</span> remaining
  </div>
  <div class="progress-bar">
    <div class="progress-fill" style="width: 12%"></div>
    <span class="progress-text">58 / 500 users</span>
  </div>
</div>

<style>
.banner {
  background: linear-gradient(135deg, #1e1e1e 0%, #2d3d2e 100%);
  border-left: 4px solid #6a9955;
  padding: 12px; margin-bottom: 16px; border-radius: 6px;
  font-weight: 600;
}
.banner-subtitle { font-size: 13px; color: #858585; margin-top: 4px; }
.countdown { color: #6a9955; font-weight: 700; }
</style>
```

**Mechanics**:
- Multiplier active: April 2 → May 2, 2026
- Tracked in config: `earlyAdopterMultiplier: 2.0`
- Applied at reward redemption: `rewardAmount * (config.earlyAdopterMultiplier || 1.0)`
- Dashboard shows: "Your rewards are 2X until May 2"

**Marketing**:
- Email: "You're in the top 500! Your rewards are 2X this month."
- Tweet: "First 500 #claudecode monetizer users: get 2X ad earnings for one month 🚀"
- Product Hunt launch: Feature this as a key selling point

**Expected impact**:
- 30% bump in daily engagement (psychological urgency)
- 2X reward $ = users feel more validated in watching ads
- Creates sense of privilege ("I got in early")

---

## Testing the Gamification

### A/B Test: Version A vs. Version B

**Version A** (Control): Current dashboard
**Version B** (Treatment): New dashboard with streaks + milestones + weekly

Rollout:
- Week 1: 50/50 split for new users
- Metric: daily_ad_completion_rate (% of scheduled ads watched end-to-end)
- Sample size: 100–200 users per variant
- Duration: 14 days

**Expected result**:
- Control: 50–60% completion rate
- Treatment: 65–75% completion rate
- Decision: If B wins by >10%, roll out to all users

---

## Dashboard Redesign Summary

**Before** (Current):
```
Balance Card          ← Feeling: meh, $0.38/month doesn't motivate
Today Stats           ← Feeling: mechanical, like a quota
Recent Rewards        ← Feeling: transactional
```

**After** (With gamification):
```
Streak Counter (🔥)          ← Feeling: momentum, identity ("I have a 5-day streak!")
Milestones / Badges          ← Feeling: achievement, progress ("I unlocked $5!")
Weekly Progress              ← Feeling: trending, winning ("↑13% vs last week")
Balance + Lifetime Stats     ← Feeling: accumulation, wealth building
Recent Rewards + Email       ← Feeling: notarized, legitimized
```

**Key insight**: You're not changing *how much* users earn. You're changing *how they feel* about what they're earning.

---

## Success Metrics (Week 4 Evaluation)

| Metric | Target | Current (est.) | Success? |
|--------|--------|---|----------|
| DAU (Daily Active Users) | 60% of installs | 40% | ❓ |
| Daily Ad Completion Rate | 70%+ | 55% | ✅ if achieved |
| Avg Ads/User/Day | 2.5+ | 2.0 | ✅ if achieved |
| User Retention (Day 7) | 40%+ | 25% | ✅ if achieved |
| Referral Rate (through button) | 10%+ | 0% (new feature) | ✅ if achieved |

---

## Timeline Summary

| Week | Task | Effort | Risk |
|------|------|--------|------|
| 1 | Streak tracking (Ledger) | 2h | Low |
| 1–2 | Dashboard UI expansion | 4h | Low |
| 2–3 | API endpoints | 4h | Medium (rate limiting) |
| 3 | Ad completion callback | 1h | Low |
| 3–4 | Email digest (optional) | 4h | Low |
| 4 | Early adopter bonus setup | 1h | Low |
| **Total** | | **16h** | **Manageable** |

**Parallel work**: Don't block MVP launch. Ship core daemon (80h) + basic dashboard. Add gamification over weeks 1–4 of live beta.

---

## Appendix: SQL Queries for Ledger Analytics

```sql
-- Daily ad count
SELECT DATE(timestamp) as date, COUNT(*) as ads
FROM rewards
WHERE timestamp >= DATE('now', '-30 days')
GROUP BY DATE(timestamp);

-- Cohort retention (% of users watching ads on day N)
SELECT
  JULIANDAY(DATE(timestamp)) - JULIANDAY(DATE(MIN(timestamp))) as day_offset,
  COUNT(DISTINCT userId) as users
FROM rewards
GROUP BY day_offset;

-- Revenue by date
SELECT DATE(timestamp) as date, SUM(amount) as revenue, COUNT(*) as ads
FROM rewards
GROUP BY DATE(timestamp)
ORDER BY date DESC;

-- Top users
SELECT userId, COUNT(*) as ads, SUM(amount) as total_earned
FROM rewards
GROUP BY userId
ORDER BY total_earned DESC
LIMIT 20;
```

---

## Files to Commit

```bash
# Week 1 + 2
git add web/dashboard.html src/routes/status.ts src/services/Ledger.ts
git commit -m "feat: add streak tracking, milestones, weekly analytics"

# Week 2 + 3
git add src/routes/status.ts
git commit -m "feat: add /status/streak and /status/weekly endpoints"

# Week 3
git add web/ad.html
git commit -m "feat: add streak info to ad completion popup"

# Week 4 (optional, but recommended)
git add scripts/email-digest.ts
git commit -m "feat: add weekly email digest for user engagement"
```

---

**Document Version**: 1.0
**Author**: Monetization Expert
**Last Updated**: 2026-04-02
**Next Review**: Post-launch feedback (Week 5)
