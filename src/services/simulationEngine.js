/**
 * Simulation Engine – Core of Loyalty Architect
 * Simulates customer earnings, tier movements, reward redemptions,
 * program cost, and expected retention lift.
 */

/**
 * Calculate points earned for a given spend amount
 * using program rules (category, multipliers, active campaigns)
 */
const calculatePoints = (spendAmount, category, rules, campaigns = [], txnDate = new Date()) => {
  const activeRules = rules.filter(r => r.status === 'active');
  // Find best matching rule
  let matchedRule = activeRules.find(r => r.category === category);
  if (!matchedRule) matchedRule = activeRules.find(r => r.category === 'all');
  if (!matchedRule) return 0;

  let basePoints = Math.floor((spendAmount / matchedRule.spend_amount) * matchedRule.points_earned);

  // Check active campaigns
  let campaignMultiplier = 1;
  let campaignBonus = 0;
  const now = txnDate instanceof Date ? txnDate : new Date(txnDate);

  for (const camp of campaigns) {
    const start = new Date(camp.start_date);
    const end = new Date(camp.end_date);
    if (now >= start && now <= end && camp.status === 'active') {
      if (camp.campaign_type === 'double_points' || camp.campaign_type === 'multiplier') {
        campaignMultiplier = Math.max(campaignMultiplier, camp.multiplier || 2);
      } else if (camp.campaign_type === 'bonus_points') {
        campaignBonus += camp.bonus_points || 0;
      }
    }
  }

  return Math.floor(basePoints * matchedRule.multiplier * campaignMultiplier) + campaignBonus;
};

/**
 * Determine tier for a customer based on annual spend
 */
const determineTier = (annualSpend, tiers) => {
  const sorted = [...tiers].sort((a, b) => b.minimum_spend - a.minimum_spend);
  for (const tier of sorted) {
    if (annualSpend >= tier.minimum_spend) return tier;
  }
  return sorted.length > 0 ? sorted[sorted.length - 1] : null;
};

/**
 * Predict next purchase amount based on segment and tier
 */
const predictNextPurchase = (customer, tier) => {
  const base = customer.annual_spend / Math.max(customer.visits || 1, 1);
  const tierMultiplier = tier ? (1 + (tier.discount_pct || 0) / 100) : 1;
  return Math.round(base * tierMultiplier * (0.9 + Math.random() * 0.3));
};

/**
 * Calculate redemption probability based on points balance
 */
const redemptionProbability = (totalPoints, rewards) => {
  if (!rewards || rewards.length === 0) return 0;
  const cheapestReward = Math.min(...rewards.map(r => r.points_cost));
  if (totalPoints >= cheapestReward * 2) return 0.65;
  if (totalPoints >= cheapestReward) return 0.35;
  return 0.10;
};

/**
 * Run full simulation for a program
 */
const runSimulation = (program, rules, tiers, rewards, campaigns, customers, params = {}) => {
  const {
    simulation_months = 12,
    avg_transactions_per_customer = 4,
    avg_transaction_value = 2500,
    redemption_rate_override = null,
    point_value_inr = 0.5
  } = params;

  const results = {
    total_customers: customers.length,
    total_points_issued: 0,
    total_points_redeemed: 0,
    total_reward_cost: 0,
    tier_breakdown: {},
    segment_breakdown: {},
    monthly_points: [],
    top_rewards: [],
    avg_points_per_customer: 0,
    estimated_retention_lift: 0,
    roi_estimate: 0,
    customer_snapshots: [],
    cost_breakdown: {
      total_reward_liability: 0,
      avg_cost_per_customer: 0,
      estimated_annual_cost: 0
    },
    what_if_scenarios: []
  };

  // Tier breakdown init
  for (const tier of tiers) {
    results.tier_breakdown[tier.tier_name] = { count: 0, avg_spend: 0, total_points: 0 };
  }

  // Segment breakdown init
  const segments = ['vip', 'frequent', 'occasional', 'inactive', 'new', 'lost'];
  for (const seg of segments) {
    results.segment_breakdown[seg] = { count: 0, avg_spend: 0, avg_points: 0, redemption_rate: 0 };
  }

  const rewardMap = {};
  for (const r of rewards) rewardMap[r.reward_id] = { ...r, redemptions: 0 };

  let totalPointsIssued = 0;
  let totalPointsRedeemed = 0;
  let totalRewardCost = 0;

  // Monthly simulation
  const monthlyData = [];
  for (let m = 0; m < simulation_months; m++) {
    monthlyData.push({ month: m + 1, points_issued: 0, points_redeemed: 0, active_customers: 0 });
  }

  // Per-customer simulation
  for (const customer of customers) {
    const annualSpend = customer.annual_spend || avg_transaction_value * avg_transactions_per_customer;
    const txnsPerYear = customer.visits || avg_transactions_per_customer;
    const tier = determineTier(annualSpend, tiers);

    let customerPoints = customer.total_points || 0;
    let customerPointsIssued = 0;
    let customerRedeemed = 0;

    // Simulate monthly transactions
    for (let m = 0; m < simulation_months; m++) {
      const monthlySpend = annualSpend / 12;
      const monthlyTxns = Math.max(1, Math.round(txnsPerYear / 12));
      const txnAmount = monthlySpend / monthlyTxns;

      for (let t = 0; t < monthlyTxns; t++) {
        const pts = calculatePoints(txnAmount, customer.preferred_category || 'all', rules, campaigns);
        customerPoints += pts;
        customerPointsIssued += pts;
        monthlyData[m].points_issued += pts;
      }

      // Check redemption this month
      const redProb = redemptionRate(customer, rewards, customerPoints, redemption_rate_override);
      if (Math.random() < redProb && rewards.length > 0 && customerPoints > 0) {
        const affordable = rewards.filter(r => r.points_cost <= customerPoints && r.status === 'active');
        if (affordable.length > 0) {
          // Pick a random affordable reward weighted by cost
          const reward = affordable[Math.floor(Math.random() * affordable.length)];
          customerRedeemed += reward.points_cost;
          customerPoints -= reward.points_cost;
          totalRewardCost += reward.cost_to_business || (reward.points_cost * point_value_inr);
          monthlyData[m].points_redeemed += reward.points_cost;
          if (rewardMap[reward.reward_id]) rewardMap[reward.reward_id].redemptions++;
        }
      }

      if (customerPointsIssued > 0) monthlyData[m].active_customers++;
    }

    // Birthday bonus
    const birthdayTier = tier;
    if (birthdayTier && birthdayTier.birthday_bonus > 0) {
      customerPoints += birthdayTier.birthday_bonus;
      customerPointsIssued += birthdayTier.birthday_bonus;
    }

    totalPointsIssued += customerPointsIssued;
    totalPointsRedeemed += customerRedeemed;

    // Tier assignment
    if (tier) {
      if (!results.tier_breakdown[tier.tier_name]) {
        results.tier_breakdown[tier.tier_name] = { count: 0, avg_spend: 0, total_points: 0 };
      }
      results.tier_breakdown[tier.tier_name].count++;
      results.tier_breakdown[tier.tier_name].avg_spend += annualSpend;
      results.tier_breakdown[tier.tier_name].total_points += customerPointsIssued;
    }

    // Segment
    const seg = customer.segment || 'new';
    if (results.segment_breakdown[seg]) {
      results.segment_breakdown[seg].count++;
      results.segment_breakdown[seg].avg_spend += annualSpend;
      results.segment_breakdown[seg].avg_points += customerPointsIssued;
    }

    // Snapshot for sample customers (first 100)
    if (results.customer_snapshots.length < 100) {
      results.customer_snapshots.push({
        customer_id: customer.customer_id,
        name: customer.name,
        annual_spend: annualSpend,
        points_earned: customerPointsIssued,
        points_redeemed: customerRedeemed,
        points_balance: customerPoints,
        tier: tier ? tier.tier_name : 'None',
        tier_color: tier ? tier.color : '#6b7280',
        segment: seg,
        next_purchase_prediction: predictNextPurchase(customer, tier)
      });
    }
  }

  // Finalize averages
  for (const tierName of Object.keys(results.tier_breakdown)) {
    const t = results.tier_breakdown[tierName];
    if (t.count > 0) t.avg_spend = Math.round(t.avg_spend / t.count);
  }
  for (const seg of Object.keys(results.segment_breakdown)) {
    const s = results.segment_breakdown[seg];
    if (s.count > 0) {
      s.avg_spend = Math.round(s.avg_spend / s.count);
      s.avg_points = Math.round(s.avg_points / s.count);
      s.redemption_rate = Math.round((s.avg_points > 0 ? 0.35 : 0) * 100);
    }
  }

  results.total_points_issued = totalPointsIssued;
  results.total_points_redeemed = totalPointsRedeemed;
  results.total_reward_cost = Math.round(totalRewardCost);
  results.avg_points_per_customer = customers.length > 0 ? Math.round(totalPointsIssued / customers.length) : 0;
  results.monthly_points = monthlyData;

  // Retention lift: programs with good rewards see 15-35% lift
  const rewardDensity = rewards.length > 0 ? Math.min(rewards.length / 5, 1) : 0;
  const tierDensity = tiers.length > 0 ? Math.min(tiers.length / 4, 1) : 0;
  results.estimated_retention_lift = Math.round((rewardDensity * 20 + tierDensity * 15) * 10) / 10;

  // ROI estimate: assume each retained customer spends 20% more
  const avgSpend = customers.length > 0
    ? customers.reduce((s, c) => s + (c.annual_spend || 0), 0) / customers.length
    : avg_transaction_value * avg_transactions_per_customer;
  const retainedCustomers = Math.round(customers.length * results.estimated_retention_lift / 100);
  const additionalRevenue = retainedCustomers * avgSpend * 0.20;
  results.roi_estimate = Math.round(additionalRevenue - totalRewardCost);

  // Top rewards by redemption
  results.top_rewards = Object.values(rewardMap)
    .sort((a, b) => b.redemptions - a.redemptions)
    .slice(0, 5)
    .map(r => ({ reward_name: r.reward_name, redemptions: r.redemptions, points_cost: r.points_cost }));

  // Cost breakdown
  results.cost_breakdown = {
    total_reward_liability: Math.round(totalPointsIssued * point_value_inr),
    actual_redemption_cost: Math.round(totalRewardCost),
    avg_cost_per_customer: customers.length > 0 ? Math.round(totalRewardCost / customers.length) : 0,
    estimated_annual_cost: Math.round(totalRewardCost / (simulation_months / 12)),
    point_value_inr
  };

  // What-if scenarios
  results.what_if_scenarios = generateWhatIfScenarios(results, rules, tiers, customers, params);

  return results;
};

const redemptionRate = (customer, rewards, points, override) => {
  if (override !== null && override !== undefined) return override;
  return redemptionProbability(points, rewards);
};

/**
 * Generate what-if scenarios for business analysis
 */
const generateWhatIfScenarios = (baseResults, rules, tiers, customers, params) => {
  const scenarios = [];
  const { point_value_inr = 0.5 } = params;

  // Scenario 1: Increase points by 50%
  const pts50 = Math.round(baseResults.total_points_issued * 1.5);
  scenarios.push({
    name: 'Increase Points by 50%',
    description: 'Award 1.5x more points per transaction',
    points_issued: pts50,
    reward_cost: Math.round(pts50 * point_value_inr * 0.35),
    retention_lift: Math.round(baseResults.estimated_retention_lift * 1.3 * 10) / 10,
    verdict: 'Higher engagement but +50% reward liability'
  });

  // Scenario 2: Lower Gold tier threshold
  const goldTier = tiers.find(t => t.tier_name.toLowerCase().includes('gold'));
  if (goldTier) {
    const newThreshold = Math.round(goldTier.minimum_spend * 0.75);
    const newGoldCount = customers.filter(c => c.annual_spend >= newThreshold).length;
    scenarios.push({
      name: `Lower Gold Threshold to ₹${newThreshold.toLocaleString()}`,
      description: `More customers reach Gold tier`,
      gold_customers_before: customers.filter(c => c.annual_spend >= goldTier.minimum_spend).length,
      gold_customers_after: newGoldCount,
      retention_lift: Math.round(baseResults.estimated_retention_lift * 1.2 * 10) / 10,
      verdict: `+${newGoldCount - customers.filter(c => c.annual_spend >= goldTier.minimum_spend).length} more Gold members`
    });
  }

  // Scenario 3: Add birthday bonus
  scenarios.push({
    name: 'Double Birthday Bonus',
    description: 'Increase birthday bonus to 1000 points',
    extra_cost: Math.round(customers.length * 1000 * point_value_inr),
    retention_lift: Math.round(baseResults.estimated_retention_lift * 1.15 * 10) / 10,
    verdict: `₹${Math.round(customers.length * 1000 * point_value_inr).toLocaleString()} additional annual cost`
  });

  return scenarios;
};

module.exports = { runSimulation, calculatePoints, determineTier };
