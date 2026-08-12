const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { JWT_SECRET, authenticate } = require('../middleware/auth');

const router = express.Router();

// Register company (owner)
router.post('/register', async (req, res) => {
  try {
    const { company_name, industry, country, currency, branches, employees, email, password } = req.body;
    if (!company_name || !email || !password) {
      return res.status(400).json({ error: 'company_name, email, password are required' });
    }
    const db = getDb();
    const existing = db.prepare('SELECT company_id FROM companies WHERE email = ?').get(email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const company_id = uuidv4();
    db.prepare(`
      INSERT INTO companies (company_id, company_name, industry, country, currency, branches, employees, email, password_hash, role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'owner')
    `).run(company_id, company_name, industry || 'Retail', country || 'India',
       currency || 'INR', branches || 1, employees || 0, email, hash);

    const token = jwt.sign({ company_id, email, role: 'owner', name: company_name }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, company_id, company_name, email, role: 'owner' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = getDb();
    const company = db.prepare('SELECT * FROM companies WHERE email = ?').get(email);
    if (!company) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, company.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { company_id: company.company_id, email: company.email, role: company.role, name: company.company_name },
      JWT_SECRET, { expiresIn: '7d' }
    );
    res.json({ token, company_id: company.company_id, company_name: company.company_name, email: company.email, role: company.role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user
router.get('/me', authenticate, (req, res) => {
  const db = getDb();
  const company = db.prepare('SELECT company_id, company_name, industry, country, currency, branches, employees, email, role, created_date FROM companies WHERE company_id = ?').get(req.user.company_id);
  res.json(company);
});

module.exports = router;
