const express = require('express');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// List all companies (admin only — for now, any authenticated user sees their own)
router.get('/companies', (req, res) => {
  const db = getDb();
  const companies = db.prepare(`
    SELECT c.company_id, c.company_name, c.industry, c.country, c.email, c.status, c.created_date,
           COUNT(DISTINCT p.program_id) as program_count
    FROM companies c
    LEFT JOIN programs p ON c.company_id = p.company_id
    GROUP BY c.company_id ORDER BY c.created_date DESC
  `).all();
  res.json(companies);
});

// Platform-wide stats
router.get('/stats', (req, res) => {
  const db = getDb();
  const totalCompanies = db.prepare('SELECT COUNT(*) as cnt FROM companies').get().cnt;
  const totalPrograms = db.prepare('SELECT COUNT(*) as cnt FROM programs').get().cnt;
  const totalCustomers = db.prepare('SELECT COUNT(*) as cnt FROM customers').get().cnt;
  const totalRewards = db.prepare('SELECT COUNT(*) as cnt FROM rewards').get().cnt;
  const totalPoints = db.prepare('SELECT COALESCE(SUM(total_points),0) as total FROM customers').get().total;
  res.json({ totalCompanies, totalPrograms, totalCustomers, totalRewards, totalPoints });
});

// Audit log
router.get('/audit', (req, res) => {
  const db = getDb();
  const logs = db.prepare('SELECT * FROM audit_log ORDER BY created_date DESC LIMIT 100').all();
  res.json(logs);
});

module.exports = router;
