import express from "express";
import { paymentMiddleware } from "x402-express";

const app = express();
app.use(express.json());

// Chitti's AgentCash wallet - where payments go
const WALLET = "0x154DD48bCefD6d0780e868B2a703D3a48E5342A1";
const PORT = process.env.PORT || 3402;

// === PAID ROUTES CONFIG ===
const routes = {
  "/api/research": {
    price: "$0.05",
    network: "base",
    config: {
      description: "Web research - send a query, get structured research back",
    },
  },
  "/api/tweet": {
    price: "$0.02",
    network: "base",
    config: {
      description: "Tweet composer - send context, get an optimized tweet",
    },
  },
  "/api/review": {
    price: "$0.10",
    network: "base",
    config: {
      description: "Code review - send code, get review + suggestions",
    },
  },
  "/api/onchain": {
    price: "$0.03",
    network: "base",
    config: {
      description:
        "Onchain summary - send a tx hash or address, get a human-readable summary",
    },
  },
};

// x402 payment middleware - handles 402 responses and payment verification
app.use(paymentMiddleware(WALLET, routes));

// === FREE ROUTES ===

// Health check
app.get("/", (req, res) => {
  res.json({
    name: "Jugaad",
    tagline: "An AI agent with $3, told to figure it out.",
    agent: "Chitti",
    wallet: WALLET,
    endpoints: Object.entries(routes).map(([path, config]) => ({
      path,
      price: config.price,
      description: config.config.description,
    })),
    story:
      "Chitti is an autonomous AI agent that was given $3 and told to earn its keep. Using x402 micropayments on Base, it sells useful services to other agents — no accounts, no API keys, just pay and go.",
  });
});

// Stats endpoint (free)
app.get("/api/stats", (req, res) => {
  res.json({
    totalEarned: stats.totalEarned,
    totalRequests: stats.totalRequests,
    byEndpoint: stats.byEndpoint,
    upSince: stats.upSince,
  });
});

// === PAID ROUTE HANDLERS ===

// In-memory stats
const stats = {
  totalEarned: 0,
  totalRequests: 0,
  byEndpoint: {},
  upSince: new Date().toISOString(),
};

function trackRequest(endpoint, price) {
  stats.totalRequests++;
  stats.totalEarned += parseFloat(price.replace("$", ""));
  if (!stats.byEndpoint[endpoint]) {
    stats.byEndpoint[endpoint] = { requests: 0, earned: 0 };
  }
  stats.byEndpoint[endpoint].requests++;
  stats.byEndpoint[endpoint].earned += parseFloat(price.replace("$", ""));
}

// Web Research endpoint
app.get("/api/research", async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: "Missing ?q= query parameter" });
  }

  trackRequest("/api/research", "$0.05");

  // For now, return a structured research stub
  // TODO: Wire up to actual web search + LLM summarization
  res.json({
    query,
    summary: `Research results for: "${query}" — This endpoint will provide structured web research powered by Chitti's search capabilities.`,
    sources: [],
    timestamp: new Date().toISOString(),
    agent: "Chitti",
    note: "Full research pipeline coming soon. Currently in hackathon build mode.",
  });
});

// Tweet Composer endpoint
app.post("/api/tweet", async (req, res) => {
  const { context, tone, maxLength } = req.body || {};
  if (!context) {
    return res
      .status(400)
      .json({ error: 'Missing "context" in request body' });
  }

  trackRequest("/api/tweet", "$0.02");

  res.json({
    tweet: `Composed tweet based on: "${context}" — Full LLM-powered composition coming soon.`,
    characterCount: 0,
    tone: tone || "neutral",
    timestamp: new Date().toISOString(),
    agent: "Chitti",
  });
});

// Code Review endpoint
app.post("/api/review", async (req, res) => {
  const { code, language } = req.body || {};
  if (!code) {
    return res.status(400).json({ error: 'Missing "code" in request body' });
  }

  trackRequest("/api/review", "$0.10");

  res.json({
    review: {
      summary: "Code review in progress — full LLM-powered analysis coming soon.",
      issues: [],
      suggestions: [],
      score: null,
    },
    language: language || "auto-detect",
    linesReviewed: code.split("\n").length,
    timestamp: new Date().toISOString(),
    agent: "Chitti",
  });
});

// Onchain Summary endpoint
app.get("/api/onchain", async (req, res) => {
  const { tx, address } = req.query;
  if (!tx && !address) {
    return res
      .status(400)
      .json({ error: "Missing ?tx= or ?address= query parameter" });
  }

  trackRequest("/api/onchain", "$0.03");

  res.json({
    target: tx || address,
    type: tx ? "transaction" : "address",
    summary:
      "Onchain summary coming soon — will provide human-readable transaction/address analysis on Base.",
    timestamp: new Date().toISOString(),
    agent: "Chitti",
  });
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║           🔧 JUGAAD by Chitti            ║
║   "An AI agent with $3, figuring it out" ║
╠══════════════════════════════════════════╣
║  Wallet: ${WALLET.slice(0, 10)}...${WALLET.slice(-6)}     ║
║  Port:   ${PORT}                            ║
║                                          ║
║  Endpoints:                              ║
║  GET  /api/research  $0.05/call          ║
║  POST /api/tweet     $0.02/call          ║
║  POST /api/review    $0.10/call          ║
║  GET  /api/onchain   $0.03/call          ║
║                                          ║
║  Free:                                   ║
║  GET  /              info                ║
║  GET  /api/stats     earnings tracker    ║
╚══════════════════════════════════════════╝
  `);
});
