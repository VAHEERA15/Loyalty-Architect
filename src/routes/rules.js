const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

const checkOwnership = (db, program_id, company_id) => {
  return db.prepare('SELECT program_id FROM programs WHERE program_id = ? AND company_id = ?').get(program_id, company_id);
};

router.get('/', (req, res) => {
  const db = getDb();
  if (!checkOwnership(db, req.params.programId, req.user.company_id)) return res.status(404).json({ error: 'Program not found' });
  const rules = db.prepare('SELECT * FROM rules WHERE program_id = ? ORDER BY priority').all(req.params.programId);
  res.json(rules);
});

router.post('/', (req, res) => {
  try {
    const { rule_name, category, condition, spend_amount, points_earned, multiplier, priority, start_date, end_date } = req.body;
    const db = getDb();
    if (!checkOwnership(db, req.params.programId, req.user.company_id)) return res.status(404).json({ error: 'Program not found' });
    const id = uuidv4();
    db.prepare(`
      INSERT INTO rules (rule_id, program_id, rule_name, category, condition, spend_amount, points_earned, multiplier, priority, start_date, end_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.programId, rule_name, category || 'all', condition || 'spend',
       spend_amount || 100, points_earned || 10, multiplier || 1, priority || 1, start_date || null, end_date || null);
    res.json(db.prepare('SELECT * FROM rules WHERE rule_id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:ruleId', (req, res) => {
  try {
    const { rule_name, category, condition, spend_amount, points_earned, multiplier, priority, start_date, end_date, status } = req.body;
    const db = getDb();
    db.prepare(`
      UPDATE rules SET rule_name=?, category=?, condition=?, spend_amount=?, points_earned=?, multiplier=?, priority=?, start_date=?, end_date=?, status=?
      WHERE rule_id = ? AND program_id = ?
    `).run(rule_name, category, condition, spend_amount, points_earned, multiplier, priority, start_date, end_date, status || 'active', req.params.ruleId, req.params.programId);
    res.json(db.prepare('SELECT * FROM rules WHERE rule_id = ?').get(req.params.ruleId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:ruleId', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM rules WHERE rule_id = ? AND program_id = ?').run(req.params.ruleId, req.params.programId);
  res.json({ success: true });
});

module.exports = router;
