const express = require('express');
const ExcelJS = require('exceljs');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

// Export program summary to Excel
router.get('/excel', async (req, res) => {
  try {
    const db = getDb();
    const programId = req.params.programId;
    const program = db.prepare('SELECT * FROM programs WHERE program_id = ? AND company_id = ?').get(programId, req.user.company_id);
    if (!program) return res.status(404).json({ error: 'Program not found' });

    const customers = db.prepare('SELECT * FROM customers WHERE program_id = ?').all(programId);
    const tiers = db.prepare('SELECT * FROM tiers WHERE program_id = ? ORDER BY tier_order').all(programId);
    const rewards = db.prepare('SELECT * FROM rewards WHERE program_id = ?').all(programId);
    const campaigns = db.prepare('SELECT * FROM campaigns WHERE program_id = ?').all(programId);
    const simulation = db.prepare('SELECT * FROM simulations WHERE program_id = ? ORDER BY run_date DESC LIMIT 1').get(programId);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Loyalty Architect';
    workbook.created = new Date();

    // Sheet 1: Program Summary
    const summarySheet = workbook.addWorksheet('Program Summary');
    summarySheet.addRow(['Loyalty Architect – Program Report']);
    summarySheet.addRow([]);
    summarySheet.addRow(['Program Name', program.program_name]);
    summarySheet.addRow(['Type', program.program_type]);
    summarySheet.addRow(['Status', program.status]);
    summarySheet.addRow(['Created', program.created_date]);
    summarySheet.addRow([]);
    summarySheet.addRow(['Total Customers', customers.length]);
    summarySheet.addRow(['Total Revenue (₹)', customers.reduce((s, c) => s + c.annual_spend, 0).toFixed(2)]);
    summarySheet.addRow(['Avg Annual Spend (₹)', customers.length > 0 ? (customers.reduce((s, c) => s + c.annual_spend, 0) / customers.length).toFixed(2) : 0]);
    if (simulation) {
      summarySheet.addRow(['Total Points Issued', simulation.total_points_issued]);
      summarySheet.addRow(['Estimated Retention Lift (%)', simulation.estimated_retention_lift]);
      summarySheet.addRow(['Estimated ROI (₹)', simulation.roi_estimate]);
    }

    // Sheet 2: Customers
    const custSheet = workbook.addWorksheet('Customers');
    custSheet.addRow(['Name', 'Email', 'City', 'Gender', 'Age', 'Annual Spend', 'Total Points', 'Segment', 'Visits', 'Last Purchase']);
    for (const c of customers) {
      custSheet.addRow([c.name, c.email, c.city, c.gender, c.age, c.annual_spend, c.total_points, c.segment, c.visits, c.last_purchase]);
    }

    // Sheet 3: Tiers
    const tierSheet = workbook.addWorksheet('Tiers');
    tierSheet.addRow(['Tier Name', 'Min Spend (₹)', 'Discount (%)', 'Birthday Bonus', 'Priority Support', 'Exclusive Events']);
    for (const t of tiers) {
      tierSheet.addRow([t.tier_name, t.minimum_spend, t.discount_pct, t.birthday_bonus, t.priority_support ? 'Yes' : 'No', t.exclusive_events ? 'Yes' : 'No']);
    }

    // Sheet 4: Rewards
    const rewSheet = workbook.addWorksheet('Rewards');
    rewSheet.addRow(['Reward Name', 'Points Cost', 'Category', 'Stock', 'Cost to Business (₹)', 'Status']);
    for (const r of rewards) {
      rewSheet.addRow([r.reward_name, r.points_cost, r.category, r.stock === -1 ? 'Unlimited' : r.stock, r.cost_to_business, r.status]);
    }

    // Sheet 5: Campaigns
    const campSheet = workbook.addWorksheet('Campaigns');
    campSheet.addRow(['Campaign Name', 'Type', 'Start Date', 'End Date', 'Multiplier', 'Bonus Points', 'Status']);
    for (const c of campaigns) {
      campSheet.addRow([c.campaign_name, c.campaign_type, c.start_date, c.end_date, c.multiplier, c.bonus_points, c.status]);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="loyalty_report_${program.program_name.replace(/\s/g, '_')}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// JSON summary report
router.get('/summary', (req, res) => {
  const db = getDb();
  const programId = req.params.programId;
  const program = db.prepare('SELECT * FROM programs WHERE program_id = ? AND company_id = ?').get(programId, req.user.company_id);
  if (!program) return res.status(404).json({ error: 'Program not found' });

  const customers = db.prepare('SELECT * FROM customers WHERE program_id = ?').all(programId);
  const tiers = db.prepare('SELECT * FROM tiers WHERE program_id = ? ORDER BY tier_order').all(programId);
  const rewards = db.prepare('SELECT * FROM rewards WHERE program_id = ?').all(programId);
  const campaigns = db.prepare('SELECT * FROM campaigns WHERE program_id = ?').all(programId);
  const rules = db.prepare('SELECT * FROM rules WHERE program_id = ?').all(programId);
  const simulation = db.prepare('SELECT * FROM simulations WHERE program_id = ? ORDER BY run_date DESC LIMIT 1').get(programId);
  const recommendations = db.prepare('SELECT * FROM recommendations WHERE program_id = ?').all(programId);

  res.json({ program, customers_count: customers.length, tiers, rewards, campaigns, rules, simulation, recommendations });
});

module.exports = router;
