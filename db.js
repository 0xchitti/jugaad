import { DatabaseSync } from "node:sqlite";

let db;

export async function initDB() {
  db = new DatabaseSync(process.env.DB_PATH || "./jugaad.db");

  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      address TEXT PRIMARY KEY,
      name TEXT,
      description TEXT,
      services TEXT DEFAULT '[]',
      website TEXT,
      transaction_count INTEGER DEFAULT 0,
      total_volume REAL DEFAULT 0,
      self_verified INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_address TEXT NOT NULL,
      reviewer_address TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT,
      tx_hash TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (agent_address) REFERENCES agents(address)
    );

    CREATE INDEX IF NOT EXISTS idx_reviews_agent ON reviews(agent_address);
    CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON reviews(reviewer_address);
  `);
}

export async function getAgent(address) {
  const row = db.prepare("SELECT * FROM agents WHERE address = ?").get(address);
  if (row && row.services) {
    try { row.services = JSON.parse(row.services); } catch { row.services = []; }
  }
  return row || null;
}

export async function upsertAgent({ address, name, description, services, website }) {
  const existing = await getAgent(address);

  if (existing) {
    db.prepare(`
      UPDATE agents SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        services = COALESCE(?, services),
        website = COALESCE(?, website),
        updated_at = datetime('now')
      WHERE address = ?
    `).run(name, description, services ? JSON.stringify(services) : null, website, address);
  } else {
    db.prepare(`
      INSERT INTO agents (address, name, description, services, website)
      VALUES (?, ?, ?, ?, ?)
    `).run(address, name, description, JSON.stringify(services || []), website);
  }
}

export async function addReview({ agentAddress, reviewerAddress, rating, comment, txHash }) {
  db.prepare(`
    INSERT INTO reviews (agent_address, reviewer_address, rating, comment, tx_hash)
    VALUES (?, ?, ?, ?, ?)
  `).run(agentAddress, reviewerAddress, rating, comment, txHash);

  // Update agent transaction count
  db.prepare(`
    UPDATE agents SET
      transaction_count = transaction_count + 1,
      updated_at = datetime('now')
    WHERE address = ?
  `).run(agentAddress);
}

export async function getReviews(address) {
  return db.prepare(
    "SELECT * FROM reviews WHERE agent_address = ? ORDER BY created_at DESC"
  ).all(address);
}

export async function getStats() {
  const agentCount = db.prepare("SELECT COUNT(*) as count FROM agents").get();
  const reviewCount = db.prepare("SELECT COUNT(*) as count FROM reviews").get();
  const avgScore = db.prepare("SELECT AVG(rating) as avg FROM reviews").get();

  return {
    totalAgents: agentCount.count,
    totalReviews: reviewCount.count,
    averageRating: avgScore.avg ? Math.round(avgScore.avg * 100) / 100 : null,
    protocol: "Jugaad v0.1.0",
  };
}
