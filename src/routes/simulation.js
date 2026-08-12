const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate } = require('../middleware/auth');
const { runSimulation } = require('../services/simulationEngine');

const router = express.Router({ mergeParams: true });
router.use(authenticate);

// Run simulation
router.post('/run', (req, res) => {
  try {
    const db = getDb();
    const programId = req.params.programId;

    // Verify ownership
    const program = db.prepare('SELECT * FROM programs WHERE program_id = ? AND company_id = ?').get(programId, req.user.company_id);
    if (!program) return res.status(404).json({ error: 'Program not found' });

    const rules = db.prepare('SELECT * FROM rules WHERE program_id = ? AND status = ?').all(programId, 'active');
    const tiers = db.prepare('SELECT * FROM tiers WHERE program_id = ? ORDER BY tier_order').all(programId);
    const rewards = db.prepare('SELECT * FROM rewards WHERE program_id = ? AND status = ?').all(programId, 'active');
    const campaigns = db.prepare('SELECT * FROM campaigns WHERE program_id = ? AND status = ?').all(programId, 'active');
    const customers = db.prepare('SELECT * FROM customers WHERE program_id = ?').all(programId);

    if (rules.length === 0) return res.status(400).json({ error: 'Add at least one points rule before simulating' });

    const params = {
      simulation_months: req.body.simulation_months || 12,
      avg_transactions_per_customer: req.body.avg_transactions_per_customer || 4,
      avg_transaction_value: req.body.avg_transaction_value || 2500,
      redemption_rate_override: req.body.redemption_rate !== undefined ? parseFloat(req.body.redemption_rate) / 100 : null,
      point_value_inr: req.body.point_value_inr || 0.5
    };

    const results = runSimulation(program, rules, tiers, rewards, campaigns, customers, params);

    // Persist simulation
    const simId = uuidv4();
    db.prepare(`
      INSERT INTO simulations (simulation_id, program_id, total_customers, total_points_issued, total_points_redeemed, total_reward_cost, tier_breakdown, segment_breakdown, avg_points_per_customer, estimated_retention_lift, roi_estimate, parameters)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      simId, programId,
      results.total_customers, results.total_points_issued, results.total_points_redeemed,
      results.total_reward_cost,
      JSON.stringify(results.tier_breakdown),
      JSON.stringify(results.segment_breakdown),
      results.avg_points_per_customer,
      results.estimated_retention_lift,
      results.roi_estimate,
      JSON.stringify(params)
    );

    // Generate and persist recommendations
    const recommendations = generateRecommendations(results, rules, tiers, rewards, campaigns);
    db.prepare('DELETE FROM recommendations WHERE program_id = ?').run(programId);
    const insertRec = db.prepare(`INSERT INTO recommendations (rec_id, program_id, category, title, description, priority) VALUES (?, ?, ?, ?, ?, ?)`);
    for (const rec of recommendations) {
      insertRec.run(uuidv4(), programId, rec.category, rec.title, rec.description, rec.priority);
    }

    res.json({ simulation_id: simId, ...results, recommendations });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Get simulation history
router.get('/history', (req, res) => {
  const db = getDb();
  const history = db.prepare('SELECT * FROM simulations WHERE program_id = ? ORDER BY run_date DESC LIMIT 10').all(req.params.programId);
  res.json(history.map(s => ({
    ...s,
    tier_breakdown: JSON.parse(s.tier_breakdown || '{}'),
    segment_breakdown: JSON.parse(s.segment_breakdown || '{}'),
    parameters: JSON.parse(s.parameters || '{}')
  })));
});

// Customer-level simulation (single customer what-if)
router.post('/customer', (req, res) => {
  try {
    const { spend_amount, category, include_birthday } = req.body;
    const db = getDb();
    const programId = req.params.programId;

    const rules = db.prepare('SELECT * FROM rules WHERE program_id = ? AND status = ?').all(programId, 'active');
    const tiers = db.prepare('SELECT * FROM tiers WHERE program_id = ? ORDER BY tier_order').all(programId);
    const campaigns = db.prepare('SELECT * FROM campaigns WHERE program_id = ? AND status = ?').all(programId, 'active');
    const rewards = db.prepare('SELECT * FROM rewards WHERE program_id = ? AND status = ?').all(programId, 'active');

    const { calculatePoints, determineTier } = require('../services/simulationEngine');
    const points = calculatePoints(spend_amount || 1000, category || 'all', rules, campaigns);
    const tier = determineTier(spend_amount || 0, tiers);
    const birthdayBonus = include_birthday && tier ? (tier.birthday_bonus || 0) : 0;

    const totalPoints = points + birthdayBonus;
    const redeemable = rewards.filter(r => r.points_cost <= totalPoints && r.status === 'active');

    res.json({
      spend_amount: spend_amount || 1000,
      points_earned: points,
      birthday_bonus: birthdayBonus,
      total_points: totalPoints,
      assigned_tier: tier ? { tier_name: tier.tier_name, color: tier.color, discount_pct: tier.discount_pct } : null,
      redeemable_rewards: redeemable.slice(0, 5),
      next_tier: getNextTier(spend_amount || 0, tiers)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const getNextTier = (spend, tiers) => {
  const sorted = [...tiers].sort((a, b) => a.minimum_spend - b.minimum_spend);
  return sorted.find(t => t.minimum_spend > spend) || null;
};

const generateRecommendations = (results, rules, tiers, rewards, campaigns) => {
  const recs = [];

  // Low redemption rate
  const redemptionRate = results.total_points_issued > 0
    ? results.total_points_redeemed / results.total_points_issued
    : 0;
  if (redemptionRate < 0.2) {
    recs.push({
      category: 'rewards',
      title: 'Low Reward Redemption Rate',
      description: `Only ${Math.round(redemptionRate * 100)}% of points are being redeemed. Consider adding lower-cost rewards (100–300 points) to drive engagement.`,
      priority: 'high'
    });
  }

  // No campaigns
  if (campaigns.length === 0) {
    recs.push({
      category: 'campaigns',
      title: 'No Active Campaigns',
      description: 'You have no campaigns running. Add a Birthday Bonus campaign and a Weekend Double Points campaign to boost engagement by ~25%.',
      priority: 'medium'
    });
  }

  // High reward cost
  if (results.cost_breakdown.avg_cost_per_customer > 500) {
    recs.push({
      category: 'cost',
      title: 'High Average Reward Cost',
      description: `Average cost per customer is ₹${results.cost_breakdown.avg_cost_per_customer}. Consider increasing minimum redemption threshold or reducing point value to control costs.`,
      priority: 'high'
    });
  }

  // Few rewards
  if (rewards.length < 3) {
    recs.push({
      category: 'rewards',
      title: 'Expand Rewards Catalog',
      description: 'You have fewer than 3 rewards. A diverse catalog (low, mid, high value) significantly improves customer engagement.',
      priority: 'medium'
    });
  }

  // Inactive segment large
  const inactiveSeg = results.segment_breakdown['inactive'];
  if (inactiveSeg && inactiveSeg.count > results.total_customers * 0.3) {
    recs.push({
      category: 'retention',
      title: 'High Inactive Customer Rate',
      description: `${inactiveSeg.count} customers (${Math.round(inactiveSeg.count / results.total_customers * 100)}%) are inactive. Launch a re-engagement campaign with double points for returning customers.`,
      priority: 'high'
    });
  }

  // Good ROI
  if (results.roi_estimate > 0) {
    recs.push({
      category: 'growth',
      title: 'Positive ROI Detected',
      description: `Estimated ROI of ₹${results.roi_estimate.toLocaleString()}. Your program is projected to generate more revenue than it costs — consider launching soon.`,
      priority: 'low'
    });
  }

  // No tiers
  if (tiers.length < 2) {
    recs.push({
      category: 'tiers',
      title: 'Add More Membership Tiers',
      description: 'Programs with 3–4 tiers see 40% higher spend per customer. Add Gold and Platinum tiers to motivate customers to spend more.',
      priority: 'medium'
    });
  }

  return recs;
};

module.exports = router;
