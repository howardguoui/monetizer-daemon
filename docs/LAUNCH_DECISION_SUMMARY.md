# Launch Decision Summary: Claude Code Monetizer

**Status**: 🔴 **BLOCKED — Anthropic Approval Required**

---

## The Situation

You're 4 weeks away from launch, but there are **3 critical legal blockers** that must be resolved before any public announcement.

---

## Three Showstopper Risks

### 1. Anthropic ToS Violation (40–60% likelihood)
**Question**: Does Anthropic permit third-party commercial use of PostToolUse hooks?
- You're embedding ads inside Claude Code (Anthropic's $20/month product)
- These hooks are likely internal-only; commercial use may violate ToS
- **If Anthropic says no**: Your entire product is shut down immediately + potential legal liability

**Action**: Email partnerships@anthropic.com TODAY. Include:
- Executive summary of daemon architecture
- Fraud prevention measures
- Revenue model
- **Ask**: "Can we proceed? If so, what approvals/requirements are needed?"

**Timeline**: 2–4 weeks for response. DO NOT PROCEED without written approval.

---

### 2. VS Code Marketplace Policy Violation (30–50% likelihood)
**Question**: Will Microsoft/Anthropic flag Claude Code for showing ads in your daemon?
- VS Code Marketplace Policy prohibits inline ads/pop-ups in extensions
- Even though daemon is standalone, it hooks into Claude Code (an extension)
- **If Microsoft escalates**: Claude Code could be delisted from marketplace, massive backlash

**Action**: Included in Anthropic email above. Request explicit permission.

**Timeline**: Same as #1 (2–4 weeks).

---

### 3. Money Transmission Licensing (10–30% likelihood at scale)
**Question**: Are you legally required to register as a money transmitter?
- At 5,000 users earning gift cards, you may trigger state/federal licensing requirements
- **If enforcement happens**: $500–10K fines, user refunds required, platform shutdown

**Action**:
- **Option A (Recommended)**: Cap annual earnings at $100/user → $50K annual at 500 users = below licensing threshold
- **Option B**: Consult with licensing attorney ($1K–3K) to verify safe thresholds
- **Option C**: Pivot to Stripe payouts instead of gift cards (shifts liability)

**Timeline**: 2 weeks (legal review) or 3–6 months (full licensing registration if needed).

---

## Other High-Impact Risks

| Risk | Action | Timeline |
|------|--------|----------|
| **FTC deceptive advertising** | Rewrite copy (remove "earn back subscription") | 1 week |
| **Fraud / Bot farms** | Implement HMAC validation + bot detection | 1–2 weeks |
| **Ad quality / Brand damage** | Add ad category rejection + brand safety SLA | 1 week |
| **User tax liability** | Add tax disclaimer + 1099 issuance process | 1 week |
| **Privacy (GDPR/CCPA)** | Draft privacy policy + data controls | 1 week |

---

## Go/No-Go Decision Tree

```
DAY 1: Email Anthropic partnerships@anthropic.com
       ↓
WEEK 2-4: Wait for Anthropic response
       ↓
       ├─ If "YES, approved with conditions":
       │  ├─ Implement conditions (2–3 weeks)
       │  ├─ Complete compliance checklist (2 weeks)
       │  └─ LAUNCH in Week 5–6 ✅
       │
       └─ If "NO" or no response:
          ├─ Pivot to alternative approach (opt-in hooks)
          ├─ Re-evaluate monetization model
          └─ Or shelve for now ⏸️
```

---

## What to Say in the Email

**Subject**: Monetizer Daemon – Commercial Use of Claude Code (Approval Needed)

**Body** (draft):
```
Hi Anthropic Partnerships,

I'm launching Monetizer Daemon, an open-source CLI tool that helps
Claude Pro users earn passive income by watching rewarded video ads
during idle wait time.

Architecture:
- Runs as local daemon (localhost:7337)
- Hooks into Claude Code's PostToolUse events
- Shows ads via AppLixir when tool duration >12s
- Earnings redeemed as gift cards

Before public launch, I need approval on two questions:

1. Does Anthropic permit third-party commercial use of PostToolUse hooks?
2. Are there any VS Code Marketplace policy conflicts with this integration?

I'm happy to:
- Share architecture docs + fraud prevention measures
- Adjust terms to align with Anthropic's requirements
- Explore revenue share model if beneficial
- Provide technical specifications or participate in a call

Can you point me toward the right contact for this approval?

Thanks,
[Your name]
[Your email]
[GitHub: link to repo]
```

---

## Timeline to Launch

| Week | Milestone | Status |
|------|-----------|--------|
| **Week 1 (Now)** | Email Anthropic | 🔴 BLOCKED |
| **Week 2–4** | Wait for approval | ⏳ Pending |
| **Week 2–4 (parallel)** | Implement compliance | ⏳ Ready to start |
| **Week 4–5** | Complete checks | ⏳ Queued |
| **Week 5–6** | **LAUNCH** | 🟡 Conditional on approval |

---

## Bottom Line

**Your daemon is technically solid.** The blockers are legal/partnership-based, not technical.

- **Best case**: Anthropic approves in 2 weeks → Launch in Week 5–6 (mid-April)
- **Realistic case**: Anthropic takes 3–4 weeks → Launch in Week 6–7 (late April)
- **Worst case**: Anthropic declines → Pivot or shelve

**Do not do any public marketing until you hear from Anthropic.** Announcing publicly before you have approval will:
1. Force Anthropic's hand (they'll have to shut you down publicly)
2. Burn your credibility
3. Make partnership harder if you pivot

**Recommended action**:
1. Email Anthropic today (April 3)
2. Work on compliance infrastructure in parallel (won't be wasted)
3. Revisit launch decision in Week 4

---

**Document Version**: 1.0
**Prepared by**: Risk & Legal Analyst
**For**: Product Leadership & Launch Team
**Status**: CRITICAL — Action Required Immediately
