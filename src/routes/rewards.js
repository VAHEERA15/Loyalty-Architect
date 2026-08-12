const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

router.get('/', (req, res) => {
  const db = getDb();
  const rewards = db.prepare('SELECT * FROM rewards WHERE program_id = ? ORDER BY points_cost').all(req.params.programId);
  res.json(rewards);
});

router.post('/', (req, res) => {
  try {
    const { reward_name, description, points_cost, stock, cost_to_business, category } = req.body;
    const db = getDb();
    const id = uuidv4();
    db.prepare(`
      INSERT INTO rewards (reward_id, program_id, reward_name, description, points_cost, stock, cost_to_business, category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.programId, reward_name, description || '', points_cost || 100, stock === undefined ? -1 : stock, cost_to_business || 0, category || 'voucher');
    res.json(db.prepare('SELECT * FROM rewards WHERE reward_id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:rewardId', (req, res) => {
  try {
    const { reward_name, description, points_cost, stock, cost_to_business, category, status } = req.body;
    const db = getDb();
    db.prepare(`
      UPDATE rewards SET reward_name=?, description=?, points_cost=?, stock=?, cost_to_business=?, category=?, status=?
      WHERE reward_id = ? AND program_id = ?
    `).run(reward_name, description, points_cost, stock, cost_to_business, category, status || 'active', req.params.rewardId, req.params.programId);
    res.json(db.prepare('SELECT * FROM rewards WHERE reward_id = ?').get(req.params.rewardId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:rewardId', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM rewards WHERE reward_id = ? AND program_id = ?').run(req.params.rewardId, req.params.programId);
  res.json({ success: true });
});

module.exports = router;
