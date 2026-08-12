const express = require('express');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const { parse } = require('csv-parse/sync');
const fs = require('fs');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);
const upload = multer({ dest: 'uploads/' });

// Assign tier based on annual spend
const assignTier = (db, programId, annualSpend) => {
  const tiers = db.prepare('SELECT * FROM tiers WHERE program_id = ? ORDER BY minimum_spend DESC').all(programId);
  for (const tier of tiers) {
    if (annualSpend >= tier.minimum_spend) return tier.tier_id;
  }
  return tiers.length > 0 ? tiers[tiers.length - 1].tier_id : null;
};

// Assign segment
const assignSegment = (visits, lastPurchase, annualSpend) => {
  if (!lastPurchase) return 'new';
  const daysSince = (Date.now() - new Date(lastPurchase).getTime()) / (1000 * 60 * 60 * 24);
  if (annualSpend > 50000) return 'vip';
  if (daysSince > 180) return 'lost';
  if (daysSince > 90) return 'inactive';
  if (visits > 20) return 'frequent';
  if (visits > 5) return 'occasional';
  return 'new';
};

router.get('/', (req, res) => {
  const db = getDb();
  const { segment, tier, page = 1, limit = 50 } = req.query;
  let query = 'SELECT c.*, t.tier_name, t.color as tier_color FROM customers c LEFT JOIN tiers t ON c.tier_id = t.tier_id WHERE c.program_id = ?';
  const params = [req.params.programId];
  if (segment) { query += ' AND c.segment = ?'; params.push(segment); }
  if (tier) { query += ' AND c.tier_id = ?'; params.push(tier); }
  query += ' ORDER BY c.annual_spend DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
  const customers = db.prepare(query).all(...params);
  const total = db.prepare('SELECT COUNT(*) as cnt FROM customers WHERE program_id = ?').get(req.params.programId).cnt;
  res.json({ customers, total, page: parseInt(page), limit: parseInt(limit) });
});

router.post('/', (req, res) => {
  try {
    const { name, email, age, gender, city, annual_spend, visits, last_purchase, birthday, preferred_category } = req.body;
    const db = getDb();
    const id = uuidv4();
    const tier_id = assignTier(db, req.params.programId, annual_spend || 0);
    const segment = assignSegment(visits || 0, last_purchase, annual_spend || 0);
    // Calculate initial points: base rule points
    const rules = db.prepare('SELECT * FROM rules WHERE program_id = ? AND status = ? ORDER BY priority').all(req.params.programId, 'active');
    let total_points = 0;
    if (rules.length > 0) {
      const baseRule = rules.find(r => r.category === 'all') || rules[0];
      total_points = Math.floor((annual_spend || 0) / baseRule.spend_amount * baseRule.points_earned);
    }
    db.prepare(`
      INSERT INTO customers (customer_id, program_id, name, email, age, gender, city, annual_spend, total_points, visits, last_purchase, birthday, preferred_category, tier_id, segment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.programId, name, email || null, age || null, gender || null, city || null,
       annual_spend || 0, total_points, visits || 0, last_purchase || null, birthday || null, preferred_category || null, tier_id, segment);
    res.json(db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CSV Import
router.post('/import', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const content = fs.readFileSync(req.file.path, 'utf-8');
    fs.unlinkSync(req.file.path);

    const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });
    const db = getDb();
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO customers (customer_id, program_id, external_id, name, email, age, gender, city, annual_spend, total_points, visits, last_purchase, birthday, preferred_category, tier_id, segment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let imported = 0;
    const insertMany = db.transaction((rows) => {
      for (const row of rows) {
        const annual_spend = parseFloat(row.annual_spend || row['Annual Spend'] || 0);
        const visits = parseInt(row.visits || row['Visits'] || 0);
        const last_purchase = row.last_purchase || row['Last Purchase'] || null;
        const tier_id = assignTier(db, req.params.programId, annual_spend);
        const segment = assignSegment(visits, last_purchase, annual_spend);
        // Points calculation
        const rules = db.prepare('SELECT * FROM rules WHERE program_id = ? AND status = ? ORDER BY priority').all(req.params.programId, 'active');
        let total_points = 0;
        if (rules.length > 0) {
          const baseRule = rules.find(r => r.category === 'all') || rules[0];
          total_points = Math.floor(annual_spend / baseRule.spend_amount * baseRule.points_earned);
        }
        insertStmt.run(
          uuidv4(), req.params.programId,
          row.customer_id || row['Customer ID'] || null,
          row.name || row['Name'] || 'Unknown',
          row.email || row['Email'] || null,
          parseInt(row.age || row['Age'] || 0) || null,
          row.gender || row['Gender'] || null,
          row.city || row['City'] || null,
          annual_spend, total_points, visits,
          last_purchase,
          row.birthday || row['Birthday'] || null,
          row.preferred_category || row['Preferred Category'] || null,
          tier_id, segment
        );
        imported++;
      }
    });
    insertMany(records);
    res.json({ success: true, imported });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Segment summary
router.get('/segments/summary', (req, res) => {
  const db = getDb();
  const segments = db.prepare(`
    SELECT segment, COUNT(*) as count, AVG(annual_spend) as avg_spend, AVG(total_points) as avg_points
    FROM customers WHERE program_id = ? GROUP BY segment
  `).all(req.params.programId);
  res.json(segments);
});

module.exports = router;
