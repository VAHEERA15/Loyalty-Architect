const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

router.get('/', (req, res) => {
  const db = getDb();
  const campaigns = db.prepare('SELECT * FROM campaigns WHERE program_id = ? ORDER BY start_date DESC').all(req.params.programId);
  res.json(campaigns);
});

router.post('/', (req, res) => {
  try {
    const { campaign_name, campaign_type, multiplier, bonus_points, cashback_pct, start_date, end_date, target_segment } = req.body;
    const db = getDb();
    const id = uuidv4();
    db.prepare(`
      INSERT INTO campaigns (campaign_id, program_id, campaign_name, campaign_type, multiplier, bonus_points, cashback_pct, start_date, end_date, target_segment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.programId, campaign_name, campaign_type || 'bonus_points',
       multiplier || 2, bonus_points || 0, cashback_pct || 0, start_date, end_date, target_segment || 'all');
    res.json(db.prepare('SELECT * FROM campaigns WHERE campaign_id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:campaignId', (req, res) => {
  try {
    const { campaign_name, campaign_type, multiplier, bonus_points, cashback_pct, start_date, end_date, target_segment, status } = req.body;
    const db = getDb();
    db.prepare(`
      UPDATE campaigns SET campaign_name=?, campaign_type=?, multiplier=?, bonus_points=?, cashback_pct=?, start_date=?, end_date=?, target_segment=?, status=?
      WHERE campaign_id = ? AND program_id = ?
    `).run(campaign_name, campaign_type, multiplier, bonus_points, cashback_pct, start_date, end_date, target_segment, status || 'active', req.params.campaignId, req.params.programId);
    res.json(db.prepare('SELECT * FROM campaigns WHERE campaign_id = ?').get(req.params.campaignId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:campaignId', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM campaigns WHERE campaign_id = ? AND program_id = ?').run(req.params.campaignId, req.params.programId);
  res.json({ success: true });
});

module.exports = router;
