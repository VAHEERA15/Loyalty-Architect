const initSchema = (db) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS companies (
      company_id    TEXT PRIMARY KEY,
      company_name  TEXT NOT NULL,
      industry      TEXT NOT NULL,
      country       TEXT NOT NULL DEFAULT 'India',
      currency      TEXT NOT NULL DEFAULT 'INR',
      branches      INTEGER DEFAULT 1,
      employees     INTEGER DEFAULT 0,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'owner',
      status        TEXT NOT NULL DEFAULT 'active',
      created_date  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS programs (
      program_id   TEXT PRIMARY KEY,
      company_id   TEXT NOT NULL,
      program_name TEXT NOT NULL,
      program_type TEXT NOT NULL DEFAULT 'points_based',
      description  TEXT,
      start_date   TEXT,
      end_date     TEXT,
      status       TEXT NOT NULL DEFAULT 'draft',
      created_date TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rules (
      rule_id       TEXT PRIMARY KEY,
      program_id    TEXT NOT NULL,
      rule_name     TEXT NOT NULL,
      category      TEXT DEFAULT 'all',
      condition     TEXT DEFAULT 'spend',
      spend_amount  REAL DEFAULT 100,
      points_earned REAL DEFAULT 10,
      multiplier    REAL DEFAULT 1,
      priority      INTEGER DEFAULT 1,
      start_date    TEXT,
      end_date      TEXT,
      status        TEXT NOT NULL DEFAULT 'active',
      created_date  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tiers (
      tier_id          TEXT PRIMARY KEY,
      program_id       TEXT NOT NULL,
      tier_name        TEXT NOT NULL,
      tier_order       INTEGER NOT NULL DEFAULT 0,
      minimum_spend    REAL NOT NULL DEFAULT 0,
      discount_pct     REAL DEFAULT 0,
      birthday_bonus   INTEGER DEFAULT 0,
      priority_support INTEGER DEFAULT 0,
      exclusive_events INTEGER DEFAULT 0,
      extra_benefits   TEXT,
      color            TEXT DEFAULT '#6b7280',
      created_date     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rewards (
      reward_id        TEXT PRIMARY KEY,
      program_id       TEXT NOT NULL,
      reward_name      TEXT NOT NULL,
      description      TEXT,
      points_cost      INTEGER NOT NULL,
      stock            INTEGER DEFAULT -1,
      cost_to_business REAL DEFAULT 0,
      category         TEXT DEFAULT 'voucher',
      status           TEXT NOT NULL DEFAULT 'active',
      created_date     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      campaign_id    TEXT PRIMARY KEY,
      program_id     TEXT NOT NULL,
      campaign_name  TEXT NOT NULL,
      campaign_type  TEXT NOT NULL DEFAULT 'bonus_points',
      multiplier     REAL DEFAULT 2,
      bonus_points   INTEGER DEFAULT 0,
      cashback_pct   REAL DEFAULT 0,
      start_date     TEXT NOT NULL,
      end_date       TEXT NOT NULL,
      target_segment TEXT DEFAULT 'all',
      status         TEXT NOT NULL DEFAULT 'active',
      created_date   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      customer_id        TEXT PRIMARY KEY,
      program_id         TEXT NOT NULL,
      external_id        TEXT,
      name               TEXT NOT NULL,
      email              TEXT,
      age                INTEGER,
      gender             TEXT,
      city               TEXT,
      annual_spend       REAL DEFAULT 0,
      total_points       INTEGER DEFAULT 0,
      redeemed_points    INTEGER DEFAULT 0,
      tier_id            TEXT,
      visits             INTEGER DEFAULT 0,
      last_purchase      TEXT,
      birthday           TEXT,
      preferred_category TEXT,
      segment            TEXT DEFAULT 'new',
      created_date       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      txn_id      TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      program_id  TEXT NOT NULL,
      amount      REAL NOT NULL,
      points_earned INTEGER NOT NULL DEFAULT 0,
      category    TEXT DEFAULT 'general',
      txn_date    TEXT NOT NULL DEFAULT (datetime('now')),
      campaign_id TEXT
    );

    CREATE TABLE IF NOT EXISTS redemptions (
      redemption_id TEXT PRIMARY KEY,
      customer_id   TEXT NOT NULL,
      reward_id     TEXT NOT NULL,
      points_used   INTEGER NOT NULL,
      redeemed_date TEXT NOT NULL DEFAULT (datetime('now')),
      status        TEXT NOT NULL DEFAULT 'completed'
    );

    CREATE TABLE IF NOT EXISTS simulations (
      simulation_id           TEXT PRIMARY KEY,
      program_id              TEXT NOT NULL,
      run_date                TEXT NOT NULL DEFAULT (datetime('now')),
      total_customers         INTEGER DEFAULT 0,
      total_points_issued     INTEGER DEFAULT 0,
      total_points_redeemed   INTEGER DEFAULT 0,
      total_reward_cost       REAL DEFAULT 0,
      tier_breakdown          TEXT,
      segment_breakdown       TEXT,
      avg_points_per_customer REAL DEFAULT 0,
      estimated_retention_lift REAL DEFAULT 0,
      roi_estimate            REAL DEFAULT 0,
      parameters              TEXT
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      rec_id       TEXT PRIMARY KEY,
      program_id   TEXT NOT NULL,
      category     TEXT NOT NULL,
      title        TEXT NOT NULL,
      description  TEXT NOT NULL,
      priority     TEXT NOT NULL DEFAULT 'medium',
      created_date TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      log_id       TEXT PRIMARY KEY,
      company_id   TEXT,
      user_email   TEXT,
      action       TEXT NOT NULL,
      entity_type  TEXT,
      entity_id    TEXT,
      details      TEXT,
      created_date TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
};

module.exports = { initSchema };
