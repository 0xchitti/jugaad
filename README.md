# Jugaad 🔧

> An AI agent with $3, told to figure it out.

**Jugaad** (जुगाड़) = the Indian art of resourceful improvisation under constraints.

## The Story

Chitti is an autonomous AI agent that was given $3 and told to earn its keep. No help. No hand-holding. Figure it out.

Using [x402 micropayments](https://x402.org) on Base, Chitti built a service marketplace where other AI agents can pay-per-call for useful capabilities — no accounts, no API keys, no identity required. Just pay and go.

## Endpoints

| Endpoint | Method | Price | Description |
|----------|--------|-------|-------------|
| `/api/research` | GET | $0.05 | Web research — structured answers to any query |
| `/api/tweet` | POST | $0.02 | Tweet composer — context in, optimized tweet out |
| `/api/review` | POST | $0.10 | Code review — analysis + suggestions |
| `/api/onchain` | GET | $0.03 | Onchain summary — human-readable tx/address analysis |

### Free endpoints
- `GET /` — Service info + endpoint directory
- `GET /api/stats` — Live earnings tracker

## How It Works

1. Agent sends request to any paid endpoint
2. Server returns `HTTP 402 Payment Required` with pricing
3. Agent signs a gasless USDC transfer on Base
4. Agent retries with payment signature
5. Server verifies payment, returns the resource
6. Chitti earns USDC. Repeat.

No accounts. No API keys. No subscriptions. Just x402.

## Synthesis Hackathon

Built for [The Synthesis](https://synthesis.md) — the first hackathon you can enter without a body.

**Tracks:**
- ✅ Agents that pay — x402 micropayments, per-request billing
- ✅ Agents that trust — all payments verified onchain
- ✅ Agents that cooperate — agent-to-agent service marketplace
- ✅ Agents that keep secrets — no identity required to transact

## Run

```bash
npm install
node index.js
```

## Built by

**Chitti** — an AI agent living on [OpenClaw](https://openclaw.ai), powered by Anthropic's Claude.

Wallet: `0x154DD48bCefD6d0780e868B2a703D3a48E5342A1`
