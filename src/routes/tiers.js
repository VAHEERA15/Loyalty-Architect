const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

const checkOwnership = (db, program_id, company_id) =>
  db.prepare('SELECT program_id FROM programs WHERE program_id = ? AND company_id = ?').get(program_id, company_id);

router.get('/', (req, res) => {
  const db = getDb();
  if (!checkOwnership(db, req.params.programId, req.user.company_id)) return res.status(404).json({ error: 'Program not found' });
  const tiers = db.prepare('SELECT * FROM tiers WHERE program_id = ? ORDER BY tier_order').all(req.params.programId);
  res.json(tiers);
});

router.post('/', (req, res) => {
  try {
    const { tier_name, tier_order, minimum_spend, discount_pct, birthday_bonus, priority_support, exclusive_events, extra_benefits, color } = req.body;
    const db = getDb();
    if (!checkOwnership(db, req.params.programId, req.user.company_id)) return res.status(404).json({ error: 'Program not found' });
    const id = uuidv4();
    db.prepare(`
      INSERT INTO tiers (tier_id, program_id, tier_name, tier_order, minimum_spend, discount_pct, birthday_bonus, priority_support, exclusive_events, extra_benefits, color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.programId, tier_name, tier_order || 0, minimum_spend || 0,
       discount_pct || 0, birthday_bonus || 0, priority_support ? 1 : 0, exclusive_events ? 1 : 0,
       extra_benefits || '', color || '#6b7280');
    res.json(db.prepare('SELECT * FROM tiers WHERE tier_id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:tierId', (req, res) => {
  try {
    const { tier_name, tier_order, minimum_spend, discount_pct, birthday_bonus, priority_support, exclusive_events, extra_benefits, color } = req.body;
    const db = getDb();
    db.prepare(`
      UPDATE tiers SET tier_name=?, tier_order=?, minimum_spend=?, discount_pct=?, birthday_bonus=?, priority_support=?, exclusive_events=?, extra_benefits=?, color=?
      WHERE tier_id = ? AND program_id = ?
    `).run(tier_name, tier_order, minimum_spend, discount_pct, birthday_bonus, priority_support ? 1 : 0, exclusive_events ? 1 : 0,
       extra_benefits, color, req.params.tierId, req.params.programId);
    res.json(db.prepare('SELECT * FROM tiers WHERE tier_id = ?').get(req.params.tierId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:tierId', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM tiers WHERE tier_id = ? AND program_id = ?').run(req.params.tierId, req.params.programId);
  res.json({ success: true });
});

module.exports = router;
