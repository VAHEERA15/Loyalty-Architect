const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// List programs for company
router.get('/', (req, res) => {
  const db = getDb();
  const programs = db.prepare('SELECT * FROM programs WHERE company_id = ? ORDER BY created_date DESC').all(req.user.company_id);
  res.json(programs);
});

// Get single program
router.get('/:id', (req, res) => {
  const db = getDb();
  const program = db.prepare('SELECT * FROM programs WHERE program_id = ? AND company_id = ?').get(req.params.id, req.user.company_id);
  if (!program) return res.status(404).json({ error: 'Program not found' });
  res.json(program);
});

// Create program
router.post('/', (req, res) => {
  try {
    const { program_name, program_type, description, start_date, end_date } = req.body;
    if (!program_name) return res.status(400).json({ error: 'program_name is required' });
    const db = getDb();
    const id = uuidv4();
    db.prepare(`
      INSERT INTO programs (program_id, company_id, program_name, program_type, description, start_date, end_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'draft')
    `).run(id, req.user.company_id, program_name, program_type || 'points_based', description || '', start_date || null, end_date || null);
    res.json(db.prepare('SELECT * FROM programs WHERE program_id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update program
router.put('/:id', (req, res) => {
  try {
    const { program_name, program_type, description, start_date, end_date, status } = req.body;
    const db = getDb();
    db.prepare(`
      UPDATE programs SET program_name=?, program_type=?, description=?, start_date=?, end_date=?, status=?
      WHERE program_id = ? AND company_id = ?
    `).run(program_name, program_type, description, start_date, end_date, status, req.params.id, req.user.company_id);
    res.json(db.prepare('SELECT * FROM programs WHERE program_id = ?').get(req.params.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete program
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM programs WHERE program_id = ? AND company_id = ?').run(req.params.id, req.user.company_id);
  res.json({ success: true });
});

module.exports = router;
