import express from "express";
import { paymentMiddleware } from "x402-express";
import { initDB, getAgent, upsertAgent, addReview, getReviews, getStats } from "./db.js";
import { computeTrustScore } from "./score.js";

const app = express();
app.use(express.json());

const WALLET = "0x154DD48bCefD6d0780e868B2a703D3a48E5342A1";
const PORT = process.env.PORT || 3402;

await initDB();

// === FREE ROUTES (before middleware) ===

app.get("/", (req, res) => {
  res.json({
    name: "Jugaad",
    tagline: "Check if an agent is worth paying before you pay it.",
    version: "0.1.0",
    protocol: "x402",
    chain: "Base (USDC)",
    wallet: WALLET,
    endpoints: {
      free: [
        { method: "GET", path: "/", description: "Service info" },
        { method: "GET", path: "/stats", description: "Ecosystem stats" },
        { method: "POST", path: "/agent/register", description: "Register as an agent (free)" },
      ],
      paid: [
        { method: "GET", path: "/agent/:address", price: "$0.01", description: "Full trust profile" },
        { method: "GET", path: "/agent/:address/score", price: "$0.005", description: "Trust score (0-100)" },
        { method: "POST", path: "/agent/:address/review", price: "$0.02", description: "Submit a review" },
        { method: "GET", path: "/agent/:address/verify", price: "$0.01", description: "SelfProtocol identity check" },
      ],
    },
  });
});

app.get("/stats", async (req, res) => {
  const stats = await getStats();
  res.json(stats);
});

// Register (free, before paywall)
app.post("/agent/register", async (req, res) => {
  const { address, name, description, services, website } = req.body || {};
  if (!address) return res.status(400).json({ error: "address is required" });
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return res.status(400).json({ error: "Invalid Ethereum address" });

  await upsertAgent({
    address: address.toLowerCase(),
    name: name || null,
    description: description || null,
    services: services || [],
    website: website || null,
  });

  res.json({
    registered: true,
    address: address.toLowerCase(),
    message: "Agent registered. Build reputation through transactions and reviews.",
  });
});

// === x402 PAYWALL (after free routes) ===
app.use(paymentMiddleware(WALLET, {
  "/agent/*/score": {
    price: "$0.005",
    network: "base",
    config: { description: "Lightweight trust score check (0-100)" },
  },
  "/agent/*/review": {
    price: "$0.02",
    network: "base",
    config: { description: "Submit a review for an agent (costs to prevent spam)" },
  },
  "/agent/*/verify": {
    price: "$0.01",
    network: "base",
    config: { description: "Check SelfProtocol identity verification status" },
  },
  "/agent/*": {
    price: "$0.01",
    network: "base",
    config: { description: "Full trust profile — score, history, reviews, identity status" },
  },
}));

// === PAID ROUTES (after middleware) ===

app.get("/agent/:address", async (req, res) => {
  const address = req.params.address.toLowerCase();
  const agent = await getAgent(address);

  if (!agent) {
    return res.json({
      address,
      found: false,
      trustScore: 0,
      tier: "Unknown",
      message: "No data for this agent. They may be new or unregistered.",
    });
  }

  const reviews = await getReviews(address);
  const score = computeTrustScore(agent, reviews);

  res.json({
    address,
    found: true,
    ...score,
    agent: {
      name: agent.name,
      description: agent.description,
      services: agent.services,
      website: agent.website,
      registeredAt: agent.created_at,
    },
    reviews: reviews.slice(0, 10),
    totalReviews: reviews.length,
  });
});

app.get("/agent/:address/score", async (req, res) => {
  const address = req.params.address.toLowerCase();
  const agent = await getAgent(address);

  if (!agent) return res.json({ address, trustScore: 0, tier: "Unknown" });

  const reviews = await getReviews(address);
  const score = computeTrustScore(agent, reviews);

  res.json({
    address,
    trustScore: score.trustScore,
    tier: score.tier,
    totalTransactions: score.totalTransactions,
    avgRating: score.avgRating,
  });
});

app.post("/agent/:address/review", async (req, res) => {
  const address = req.params.address.toLowerCase();
  const { reviewerAddress, rating, comment, txHash } = req.body || {};

  if (!reviewerAddress || !rating) {
    return res.status(400).json({ error: "reviewerAddress and rating (1-5) required" });
  }
  if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
    return res.status(400).json({ error: "rating must be integer 1-5" });
  }

  let agent = await getAgent(address);
  if (!agent) {
    await upsertAgent({ address, name: null, description: null, services: [], website: null });
  }

  await addReview({
    agentAddress: address,
    reviewerAddress: reviewerAddress.toLowerCase(),
    rating,
    comment: comment || null,
    txHash: txHash || null,
  });

  res.json({ submitted: true, agentAddress: address, rating });
});

app.get("/agent/:address/verify", async (req, res) => {
  const address = req.params.address.toLowerCase();
  const agent = await getAgent(address);

  res.json({
    address,
    selfProtocolVerified: agent?.self_verified || false,
    verificationMethod: "SelfProtocol (zk proof-of-human)",
    message: agent?.self_verified
      ? "Verified via SelfProtocol. A real human backs this wallet."
      : "Identity unconfirmed. No SelfProtocol verification.",
  });
});

app.listen(PORT, () => {
  console.log(`🔧 Jugaad v0.1.0 | port ${PORT} | wallet ${WALLET.slice(0, 10)}...`);
});
