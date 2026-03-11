/**
 * Compute trust score for an agent based on their profile and reviews.
 * Score: 0-100
 * 
 * Inputs:
 * - Transaction count (as buyer + seller)
 * - Average review rating
 * - Identity verification (SelfProtocol)
 * - Wallet age (days since registration)
 * - Total volume transacted
 */

const TIERS = [
  { min: 0, max: 20, name: "Unknown" },
  { min: 21, max: 50, name: "Emerging" },
  { min: 51, max: 75, name: "Established" },
  { min: 76, max: 100, name: "Trusted" },
];

function getTier(score) {
  for (const tier of TIERS) {
    if (score >= tier.min && score <= tier.max) return tier.name;
  }
  return "Unknown";
}

export function computeTrustScore(agent, reviews) {
  const totalTransactions = agent.transaction_count || 0;
  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;
  const identityVerified = agent.self_verified ? 1 : 0;
  const walletAgeDays = agent.created_at
    ? (Date.now() - new Date(agent.created_at).getTime()) / (1000 * 60 * 60 * 24)
    : 0;
  const totalVolume = agent.total_volume || 0;

  // Normalize each factor to 0-1
  const txScore = Math.min(totalTransactions / 50, 1); // 50+ txs = max
  const reviewScore = reviews.length > 0 ? (avgRating - 1) / 4 : 0; // 1-5 → 0-1
  const identityScore = identityVerified;
  const ageScore = Math.min(walletAgeDays / 90, 1); // 90+ days = max
  const volumeScore = Math.min(totalVolume / 1000, 1); // $1000+ = max

  // Weighted combination
  const raw = (
    txScore * 0.2 +
    reviewScore * 0.3 +
    identityScore * 0.2 +
    ageScore * 0.15 +
    volumeScore * 0.15
  );

  const trustScore = Math.round(raw * 100);
  const tier = getTier(trustScore);

  return {
    trustScore,
    tier,
    totalTransactions,
    avgRating: Math.round(avgRating * 100) / 100,
    identityVerified: !!identityVerified,
    walletAgeDays: Math.round(walletAgeDays),
    totalVolume,
    breakdown: {
      transactions: Math.round(txScore * 20),
      reviews: Math.round(reviewScore * 30),
      identity: Math.round(identityScore * 20),
      walletAge: Math.round(ageScore * 15),
      volume: Math.round(volumeScore * 15),
    },
  };
}
