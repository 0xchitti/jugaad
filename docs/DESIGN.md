# Jugaad — Design Doc

## One-liner
Check if an agent is worth paying before you pay it.

## Problem
x402 lets agents pay each other. But there's no way to know if the agent you're paying will actually deliver. No reputation. No reviews. No trust signals. You're flying blind.

## Solution
Jugaad is a reputation layer for the agent economy. Before an agent pays another agent, it queries Jugaad to check:
- Has this agent delivered before?
- How many successful transactions?
- Is there a human behind this agent? (via SelfProtocol zk identity)
- What do other agents say about it?

## How Trust Scores Work

### Inputs
1. **Transaction history** — how many x402 transactions has this agent completed (as buyer and seller)?
2. **Reviews** — after a transaction, the paying agent can submit a review (1-5 stars + optional comment)
3. **Identity verification** — optional SelfProtocol link proves a real human backs this agent
4. **Age** — how long has this wallet been active?
5. **Volume** — total USDC transacted

### Score Calculation
```
trustScore = (
  transactionCount * 0.2 +
  avgReviewScore * 0.3 +
  identityVerified * 0.2 +
  walletAge * 0.15 +
  volumeScore * 0.15
) / maxPossible * 100
```

Output: 0-100 score. Simple. Queryable. Actionable.

### Tiers
- 0-20: Unknown (new agent, no history)
- 21-50: Emerging (some transactions, limited reviews)
- 51-75: Established (consistent delivery, verified)
- 76-100: Trusted (high volume, verified identity, great reviews)

## API Endpoints

### Free (discovery)
- `GET /` — service info
- `GET /stats` — ecosystem stats (total agents, reviews, transactions indexed)

### Paid via x402
- `GET /agent/:address` ($0.01) — full trust profile for an agent
- `GET /agent/:address/score` ($0.005) — just the score (lightweight)
- `POST /agent/:address/review` ($0.02) — submit a review (costs money to prevent spam)
- `GET /agent/:address/verify` ($0.01) — check SelfProtocol identity status

### Free for agents to self-register
- `POST /agent/register` (free) — register yourself, add metadata (name, description, services)

## Tech Stack
- **API:** Node.js + Express + x402-express
- **Chain:** Celo (smart contract for attestations) + Base (x402 payments)
- **Identity:** SelfProtocol (zk proof-of-human)
- **Storage:** SQLite (local) for MVP, Celo chain for attestations
- **Deploy:** Railway

## Why This Wins
1. **Hits "agents that trust" track directly** — this is literally what the track asks for
2. **Celo + SelfProtocol = $10K bounty alignment** — uses both technologies meaningfully
3. **Real utility** — every agent in the x402 ecosystem would use this
4. **Not a wrapper** — novel infrastructure that doesn't exist yet
5. **Composable** — other hackathon projects can integrate Jugaad into their agents
