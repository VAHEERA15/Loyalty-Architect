const express = require('express');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

// Main analytics dashboard
router.get('/dashboard', (req, res) => {
  const db = getDb();
  const programId = req.params.programId;

  const program = db.prepare('SELECT * FROM programs WHERE program_id = ? AND company_id = ?').get(programId, req.user.company_id);
  if (!program) return res.status(404).json({ error: 'Program not found' });

  const totalCustomers = db.prepare('SELECT COUNT(*) as cnt FROM customers WHERE program_id = ?').get(programId).cnt;
  const totalPointsIssued = db.prepare('SELECT COALESCE(SUM(total_points),0) as total FROM customers WHERE program_id = ?').get(programId).total;
  const totalPointsRedeemed = db.prepare('SELECT COALESCE(SUM(redeemed_points),0) as total FROM customers WHERE program_id = ?').get(programId).total;
  const avgSpend = db.prepare('SELECT COALESCE(AVG(annual_spend),0) as avg FROM customers WHERE program_id = ?').get(programId).avg;
  const totalRevenue = db.prepare('SELECT COALESCE(SUM(annual_spend),0) as total FROM customers WHERE program_id = ?').get(programId).total;

  // Tier distribution
  const tierDist = db.prepare(`
    SELECT t.tier_name, t.color, COUNT(c.customer_id) as count
    FROM tiers t LEFT JOIN customers c ON t.tier_id = c.tier_id AND c.program_id = ?
    WHERE t.program_id = ?
    GROUP BY t.tier_id ORDER BY t.tier_order
  `).all(programId, programId);

  // Segment distribution
  const segmentDist = db.prepare(`
    SELECT segment, COUNT(*) as count, AVG(annual_spend) as avg_spend
    FROM customers WHERE program_id = ? GROUP BY segment
  `).all(programId);

  // Recent redemptions
  const recentRedemptions = db.prepare(`
    SELECT r.redemption_id, r.redeemed_date, r.points_used, rw.reward_name, c.name as customer_name
    FROM redemptions r
    JOIN rewards rw ON r.reward_id = rw.reward_id
    JOIN customers c ON r.customer_id = c.customer_id
    WHERE rw.program_id = ?
    ORDER BY r.redeemed_date DESC LIMIT 10
  `).all(programId);

  // Latest simulation
  const latestSim = db.prepare('SELECT * FROM simulations WHERE program_id = ? ORDER BY run_date DESC LIMIT 1').get(programId);

  // Recommendations
  const recommendations = db.prepare('SELECT * FROM recommendations WHERE program_id = ? ORDER BY priority DESC LIMIT 5').all(programId);

  // KPIs
  const activeCustomers = db.prepare(`SELECT COUNT(*) as cnt FROM customers WHERE program_id = ? AND segment NOT IN ('inactive','lost')`).get(programId).cnt;
  const churnRate = totalCustomers > 0 ? Math.round(((totalCustomers - activeCustomers) / totalCustomers) * 100) : 0;
  const clv = avgSpend > 0 ? Math.round(avgSpend * 3.5) : 0; // 3.5 year estimated lifetime

  res.json({
    program,
    kpis: {
      total_customers: totalCustomers,
      active_customers: activeCustomers,
      total_revenue: Math.round(totalRevenue),
      avg_spend: Math.round(avgSpend),
      total_points_issued: totalPointsIssued,
      total_points_redeemed: totalPointsRedeemed,
      redemption_rate: totalPointsIssued > 0 ? Math.round((totalPointsRedeemed / totalPointsIssued) * 100) : 0,
      churn_rate: churnRate,
      customer_lifetime_value: clv,
      repeat_purchase_rate: Math.round(activeCustomers / Math.max(totalCustomers, 1) * 100)
    },
    tier_distribution: tierDist,
    segment_distribution: segmentDist,
    recent_redemptions: recentRedemptions,
    latest_simulation: latestSim ? {
      ...latestSim,
      tier_breakdown: JSON.parse(latestSim.tier_breakdown || '{}'),
      segment_breakdown: JSON.parse(latestSim.segment_breakdown || '{}')
    } : null,
    recommendations
  });
});

// Campaign performance
router.get('/campaigns', (req, res) => {
  const db = getDb();
  const campaigns = db.prepare('SELECT * FROM campaigns WHERE program_id = ? ORDER BY start_date DESC').all(req.params.programId);
  // Simulate performance metrics
  const withMetrics = campaigns.map(c => ({
    ...c,
    customers_reached: Math.round(Math.random() * 5000 + 500),
    points_issued: Math.round(Math.random() * 100000 + 10000),
    roi: Math.round((Math.random() * 3 + 0.5) * 10) / 10
  }));
  res.json(withMetrics);
});

module.exports = router;
