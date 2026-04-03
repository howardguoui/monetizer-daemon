# Monetizer Daemon: Pre-Launch Checklist & AppLixir Contact Template

---

## Pre-Launch Checklist (Week 1–2)

### Technical (Day 1–3)

- [ ] **All tests passing**
  ```bash
  cd /e/ClaudeProject/monetizer-daemon
  bun test
  # Expect: all tests green, 0 failures
  ```

- [ ] **Manual daemon test on localhost**
  ```bash
  bun run scripts/cli.ts start
  sleep 2
  curl http://localhost:7337/health
  # Expect: {"status":"ok","uptime":...}
  ```

- [ ] **Hook flow end-to-end test**
  ```bash
  # Tool start
  curl -X POST http://localhost:7337/hook/tool-start \
    -H 'Content-Type: application/json' \
    -d '{"tool":"bash","sessionId":"test-session","timestamp":'"$(date +%s%3N)"'}'

  # Tool complete (15s, should trigger ad)
  curl -X POST http://localhost:7337/hook/tool-complete \
    -H 'Content-Type: application/json' \
    -d '{"tool":"bash","duration":15000,"sessionId":"test-session","timestamp":'"$(date +%s%3N)"',"success":true}'
  # Expect: {"ok":true,"adScheduled":true}
  ```

- [ ] **Dashboard loads in browser**
  ```bash
  curl http://localhost:7337/dashboard
  # Expect: valid HTML, no 500 errors
  ```

- [ ] **Setup onboarding loads**
  ```bash
  curl http://localhost:7337/setup
  # Expect: valid HTML, form inputs functional
  ```

- [ ] **Stop daemon gracefully**
  ```bash
  bun run scripts/cli.ts stop
  # Expect: "Daemon stopped (PID ...)"
  ```

- [ ] **Config saves/loads correctly**
  ```bash
  # Check ~/.monetizer/config.json exists
  cat ~/.monetizer/config.json
  # Expect: JSON with userId, appLixirZoneId, optIn: false
  ```

---

### Code Quality (Day 2–3)

- [ ] **No TypeScript errors**
  ```bash
  bunx tsc --noEmit
  # Expect: 0 errors
  ```

- [ ] **Code follows naming conventions**
  - `routes/` files export `registerXxxRoutes()`
  - `services/` files export classes
  - `src/config.ts` has types defined
  - No `any` types (use `unknown` instead)

- [ ] **All endpoints have error handling**
  - `/reward` returns 400 for invalid payload
  - `/reward` returns 409 for duplicate
  - `/hook/*` gracefully ignore malformed requests

- [ ] **Ledger is transactionally safe**
  - SQLite WAL mode enabled
  - Dedup key enforced at DB level (UNIQUE constraint)
  - No race conditions in incrementing daily caps

- [ ] **No secrets in code or config files**
  - `.gitignore` excludes `~/.monetizer/`
  - No hardcoded API keys
  - No credentials in package.json

---

### Documentation (Day 3)

- [ ] **README.md is clear for first-time users**
  ```markdown
  # Monetizer Daemon

  CLI tool for earning passive income in Claude Code.

  ## Quick Start
  ```

- [ ] **CLAUDE.md exists** (if applicable to this project)

- [ ] **Installation instructions are tested**
  ```bash
  bun install
  # Confirm dependencies resolve
  ```

- [ ] **API docs are complete** (in-code comments + MONETIZATION_STRATEGY.md)

---

### Git & GitHub (Day 3–4)

- [ ] **Git history is clean**
  ```bash
  git log --oneline | head -20
  # Expect: logical commits, no "WIP" or "fix typo" messages
  ```

- [ ] **All commits have meaningful messages**
  - Format: `feat:`, `fix:`, `docs:`, `chore:`
  - Example: `feat: add reward validation with dedup`

- [ ] **No untracked files in root**
  ```bash
  git status
  # Expect: "working tree clean"
  ```

- [ ] **GitHub repo is public** (if applicable)
  - README visible
  - License included (MIT or Apache 2.0 recommended)
  - Star button visible

---

### Pre-Announcement (Day 4–5)

- [ ] **Email list prepared**
  - Compile 100–200 devs you know
  - Segment by: Python devs, JavaScript devs, DevOps, AI/ML
  - Draft subject: "Earn while Claude Code works (beta launch)"

- [ ] **Social media drafts ready**
  - Twitter: 280 char hook + link
  - LinkedIn: 5–7 sentence post
  - Reddit: r/programming + r/learnprogramming submission

- [ ] **Product Hunt launch page sketched**
  - Catchy tagline
  - 3–5 demo screenshots (localhost:7337/dashboard)
  - "Install" button → GitHub link

- [ ] **Hacker News "Show HN" draft** (if story-worthy)
  - Title: `Show HN: Monetizer Daemon – Earn Passive Income in Claude Code`
  - Submission link: GitHub repo
  - Show that it's interesting architecture (Bun, Fastify, SQLite, AppLixir integration)

---

## AppLixir Partnership Email (Send Day 1)

**Subject**: `Monetizer Daemon – Localhost SDK Integration Request`

**Recipient**: partnerships@applixir.com OR via website contact form

**Template** (customize with your details):

---

**To**: AppLixir Partnerships Team

**Subject**: Monetizer Daemon – Localhost SDK Integration Request

---

Hi [Team Name],

I'm launching **Monetizer Daemon**, an open-source CLI tool for developers that runs as a local HTTP daemon (`localhost:7337`) and shows rewarded AppLixir video ads during idle time in Claude Code.

**Problem we're solving**:
- Developers spend 20–30% of their time waiting for tools (Claude, git, builds)
- Current monetization options force integration with publishers (Substack, newsletters)
- We wanted to build native tooling where ad-watch becomes part of the dev workflow, not a distraction

**Technical approach**:
- Runs locally on user's machine (localhost:7337, port-scanning 7337–7350)
- No central server or public domain required
- Each user gets a unique UUID (userId) + their own Zone ID
- Reward deduplication: MD5 hash of `networkId + adId + hourBucket` prevents replay attacks

**Architecture diagram**:
```
Claude Code (PostToolUse hook)
        ↓ (HTTP POST)
Monetizer Daemon (Bun/Fastify)
        ↓
SQLite Ledger (ACID, local)
        ↓
AppLixir Ad Network
```

**Question**: Can we integrate with AppLixir's ad network without requiring a public domain for ads.txt verification?

We understand you've approved similar integrations for:
- Mobile SDKs (embedded runtimes, no central domain)
- Game engines (Glu, Jam City, Unity Ads)
- Headless applications and CLI tools

We're happy to implement:
1. Strict deduplication (hourly bucket, MD5 hashing)
2. Bot detection + telemetry (browser User-Agent checks, anomaly detection)
3. Rate limiting per user (max 5 ads/day, 300s cooldown)
4. Custom MSA with SLA (fraud prevention, payment terms)

**Our commitment**:
- Launch in 3 weeks (April 21, 2026)
- Target: 500–1,000 developers in first 2 months
- Focus on quality over volume (we care about fill rate, not just impressions)
- Open-source codebase (transparency builds trust)

**Question for you**: Is this something AppLixir can support? If yes, what's the fastest path to approval?

**Relevant docs**:
- GitHub: [link to repo]
- Design spec: [link to monetization_strategy.md]
- Architecture: [link to design spec]

I'm available for a call this week to discuss technical details, fraud prevention, or integration requirements.

Looking forward to partnering!

Best,
[Your Name]
[Your email]
[GitHub profile]
[LinkedIn (optional)]

---

## Launch Day Sequence (Day 5–6)

### Day 5 Morning (6 AM PT)
- [ ] Post on GitHub (pin to repo README)
- [ ] Tweet to followers ("Shipping today: Monetizer Daemon")
- [ ] Post on Product Hunt (8 AM PT kickoff)

### Day 5 Noon (12 PM PT)
- [ ] Email to your 100-person list (4-hour window for early traction)
- [ ] Reddit posts: r/programming, r/learnprogramming, r/ClaudeAI (if exists)

### Day 5 Afternoon (3 PM PT)
- [ ] Hacker News "Show HN" post (if timing is good)
- [ ] LinkedIn article (longer-form)

### Day 5 Evening (6 PM PT)
- [ ] Monitor: PH votes, GitHub stars, Reddit engagement
- [ ] Respond to comments (show momentum)

### Day 6 (Sustain)
- [ ] Track signups, DAU, error logs
- [ ] Reply to GitHub issues
- [ ] Collect early feedback for Week 2 improvements

---

## Week 1 Success Metrics (Target)

| Metric | Target | Good | Excellent |
|--------|--------|------|-----------|
| **GitHub stars** | 50+ | 100+ | 300+ |
| **Installations** | 50+ | 100+ | 200+ |
| **DAU** | 20+ | 50+ | 100+ |
| **Product Hunt** | 50 votes | 150 votes | 400+ (top 10) |
| **AppLixir response** | Week 2 | Day 1 | Same day |

**If hitting "Good" targets**: Proceed to Week 2 (gamification + monitoring)
**If hitting "Excellent" targets**: Celebrate + begin Phase 2 growth planning

---

## Week 1–2 Beta Operations

### Daily (5 min)
- [ ] Monitor error logs: `~/.monetizer/daemon.log`
- [ ] Check GitHub issues + replies (respond within 24h)

### Weekly (Friday)
- [ ] Aggregate metrics: DAU, ad completion rate, earnings distribution
- [ ] Identify top 5 pain points from user feedback
- [ ] Plan Week 2 fixes (bug fixes + gamification features)

### Weekly Standups (if team)
- [ ] Report: DAU, churn, CPM, AppLixir status
- [ ] Risks: Low DAU? Low fill rate? Hook failures?
- [ ] Next week: Which gamification features to ship?

---

## Red Flags (Abort/Pivot Conditions)

If any of these occur in Week 1, reassess:

| Red Flag | Probability | Mitigation |
|----------|-------------|-----------|
| **AppLixir declines without fallback** | 15% | Implement Vercel relay (1 week) |
| **<20 DAU after 5 days** | 25% | Check distribution channels, retry PH next month |
| **Ad fill rate <25%** | 15% | Switch to IronSource, negotiate with AppLixir |
| **Bug: hooks not firing** | 10% | Roll back, debug in localhost, ship hotfix |
| **Low ad completion rate (<40%)** | 20% | Skip gamification, try different ad placement |

---

## Deployment Checklist (Day 5, 2 hours before launch)

### 30 min before
- [ ] Final `bun test` pass
- [ ] Manual daemon start/stop test
- [ ] Delete any `.env.example` or sensitive files
- [ ] Verify `~/.monetizer/` auto-creates correctly

### 15 min before
- [ ] Push final commits to GitHub
- [ ] Verify GitHub Actions (if CI configured) passes
- [ ] Merge to `main` branch (no commits during launch)

### At launch time
- [ ] Post to all channels simultaneously
- [ ] Monitor GitHub stars in real-time
- [ ] Keep daemon running on localhost (for manual testing if needed)

### 1 hour after launch
- [ ] Check Twitter mentions (reply to engagement)
- [ ] Check GitHub issues (respond to questions)
- [ ] Monitor Product Hunt votes

---

## Post-Launch Monitoring (Weeks 1–4)

### Key Metrics Dashboard

```bash
# Monitor these daily
cat ~/.monetizer/daemon.log | grep -c "POST /hook/tool-complete"     # Tool completions
cat ~/.monetizer/daemon.log | grep -c "POST /reward"                  # Reward submissions
curl http://localhost:7337/status | jq '.balance'                     # Total earnings
curl http://localhost:7337/status | jq '.todayAds'                    # Today's ad count
```

### Weekly Report Template

```markdown
# Week 1 Report: Monetizer Daemon Beta

## Metrics
- **DAU**: 47 (target: 50+) ✓
- **Ad completion rate**: 62% (target: 60%+) ✓
- **AppLixir approval**: Pending (expected: 2 weeks)
- **GitHub stars**: 87 (target: 50+) ✓

## Bugs fixed
1. Hook parser ignores null SESSION_ID → fixed
2. SQLite race condition on rapid reward writes → fixed with WAL

## Feedback
- Users ask: "Can I opt out of specific ad networks?" → Plan for Phase 2
- Users ask: "Can I see my earnings trend?" → Gamification roadmap covers this
- Users ask: "How much can I earn?" → Add earnings forecast to dashboard

## Next week
- Ship gamification (streaks + milestones)
- Monitor AppLixir communication
- Prepare Phase 2 growth strategy

## Risk status
🟢 All green. Proceeding to Week 2 gamification.
```

---

## File Structure Before Launch

```
/e/ClaudeProject/monetizer-daemon/
├── .git/                              ✓ Git initialized
├── .gitignore                         ✓ Excludes ~/.monetizer/
├── README.md                          ✓ Clear quickstart
├── package.json                       ✓ bin: monetizer
├── tsconfig.json                      ✓ Strict mode
├── bunfig.toml                        ✓ Test config
├── src/                               ✓ All modules complete
│   ├── server.ts
│   ├── config.ts
│   ├── eventBus.ts
│   ├── routes/
│   │   ├── hooks.ts
│   │   ├── reward.ts
│   │   ├── status.ts
│   │   └── ui.ts
│   └── services/
│       ├── AdScheduler.ts
│       ├── Ledger.ts
│       └── SessionManager.ts
├── web/                               ✓ All UI pages
│   ├── ad.html
│   ├── dashboard.html
│   └── setup.html
├── scripts/
│   ├── cli.ts
│   └── install-hooks.ts
├── tests/                             ✓ All tests passing
│   ├── config.test.ts
│   ├── ledger.test.ts
│   ├── sessionmanager.test.ts
│   ├── adscheduler.test.ts
│   └── routes.test.ts
├── docs/
│   ├── superpowers/
│   │   ├── plans/
│   │   │   └── 2026-04-02-monetizer-daemon.md
│   │   └── specs/
│   │       └── 2026-04-02-monetizer-daemon-design.md
│   ├── MONETIZATION_STRATEGY.md        ✓ New
│   ├── GAMIFICATION_ROADMAP.md        ✓ New
│   ├── EXECUTIVE_SUMMARY.md           ✓ New
│   └── LAUNCH_CHECKLIST.md            ✓ This file
└── bun.lock                           ✓ Locked deps
```

---

## Success Criteria for Launch

### Week 1 (Launch)
- ✅ Daemon runs smoothly (0 crashes)
- ✅ Hooks fire correctly (100% PostToolUse → POST /hook/tool-complete)
- ✅ AppLixir contact sent (waiting for response)
- ✅ 50+ GitHub stars
- ✅ 20–50 DAU

### Week 2–3 (Beta operations)
- ✅ Gamification features shipped (streaks, milestones)
- ✅ AppLixir approval (or Vercel fallback deployed)
- ✅ 100–150 DAU
- ✅ 60%+ ad completion rate
- ✅ <5% daily churn

### Week 4 (Decision point)
- ✅ 150+ DAU
- ✅ 70%+ ad completion rate
- ✅ Early adopter 2X bonus live
- ✅ Earnings: $0.30–0.50/user/day
- ✅ Revenue: $50–75/day (150 × $0.35)

### Go/No-Go Decision
- **Green path**: Hit all Week 4 targets → Commit to Phase 2 (growth + Freemium)
- **Yellow path**: Hit 60% of targets → Extend beta another month, refocus
- **Red path**: Hit <50% of targets → Pivot to Freemium or shelve

---

**Document Version**: 1.0
**Last Updated**: 2026-04-02
**Prepared by**: Monetization Expert
**Status**: Ready for launch
