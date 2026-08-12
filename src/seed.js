/**
 * Seed demo data — uses sql.js (no native compilation)
 * Run: node src/seed.js
 */
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { initDb } = require('./database/db');

const seed = async () => {
  const db = await initDb();
  console.log('🌱 Seeding demo data...');

  const existing = db.prepare("SELECT company_id FROM companies WHERE email = 'demo@acme.com'").get();
  if (existing) { console.log('✅ Demo data already exists. Skipping.'); return; }

  const hash = await bcrypt.hash('demo1234', 10);
  const companyId = uuidv4();
  db.prepare(`INSERT INTO companies (company_id,company_name,industry,country,currency,branches,employees,email,password_hash,role)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).run(companyId,'ACME Supermarket','Retail','India','INR',20,500,'demo@acme.com',hash,'owner');
  console.log('✅ Company: ACME Supermarket (demo@acme.com / demo1234)');

  const programId = uuidv4();
  db.prepare(`INSERT INTO programs (program_id,company_id,program_name,program_type,description,status)
    VALUES (?,?,?,?,?,?)`).run(programId,companyId,'Super Rewards','points_based','Flagship loyalty program','active');
  console.log('✅ Program: Super Rewards');

  const rules = [
    ['Base Points','all',100,10,1,1],
    ['Electronics 2x','electronics',100,10,2,2],
    ['Fashion 1.5x','fashion',100,10,1.5,3],
    ['Grocery Base','grocery',100,10,1,4],
  ];
  for (const [name,cat,spend,pts,mult,pri] of rules)
    db.prepare(`INSERT INTO rules (rule_id,program_id,rule_name,category,spend_amount,points_earned,multiplier,priority) VALUES (?,?,?,?,?,?,?,?)`).run(uuidv4(),programId,name,cat,spend,pts,mult,pri);
  console.log('✅ 4 points rules');

  const tiers = [
    ['Silver',0,0,5,0,0,0,'#94a3b8'],
    ['Gold',1,20000,10,500,0,0,'#f59e0b'],
    ['Platinum',2,50000,15,1000,1,0,'#a855f7'],
    ['Diamond',3,100000,20,2000,1,1,'#3b82f6'],
  ];
  const tierIds = {};
  for (const [name,order,spend,disc,bday,ps,ee,color] of tiers) {
    const id = uuidv4(); tierIds[name] = id;
    db.prepare(`INSERT INTO tiers (tier_id,program_id,tier_name,tier_order,minimum_spend,discount_pct,birthday_bonus,priority_support,exclusive_events,color) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id,programId,name,order,spend,disc,bday,ps,ee,color);
  }
  console.log('✅ 4 tiers (Silver/Gold/Platinum/Diamond)');

  const rewards = [
    ['Free Coffee','Enjoy a free beverage',100,50,'food'],
    ['Movie Ticket','One ticket at partner cinemas',500,200,'entertainment'],
    ['₹500 Voucher','In-store shopping voucher',1000,500,'voucher'],
    ['₹1000 Amazon Card','Amazon India gift card',2000,1000,'voucher'],
    ['Weekend Getaway','1-night hotel stay',10000,5000,'travel'],
    ['Premium Laptop','High-performance laptop',25000,40000,'product'],
  ];
  for (const [name,desc,pts,cost,cat] of rewards)
    db.prepare(`INSERT INTO rewards (reward_id,program_id,reward_name,description,points_cost,cost_to_business,category,stock) VALUES (?,?,?,?,?,?,?,-1)`).run(uuidv4(),programId,name,desc,pts,cost,cat);
  console.log('✅ 6 rewards');

  const y = new Date().getFullYear();
  const campaigns = [
    ['Diwali Double Points','double_points',2,0,`${y}-10-15`,`${y}-11-15`,'all'],
    ['Weekend Bonus','bonus_points',1,50,`${y}-01-01`,`${y}-12-31`,'all'],
    ['Birthday Special','birthday',1,500,`${y}-01-01`,`${y}-12-31`,'all'],
    ['Referral Reward','referral',1,200,`${y}-01-01`,`${y}-12-31`,'new'],
  ];
  for (const [name,type,mult,bonus,start,end,seg] of campaigns)
    db.prepare(`INSERT INTO campaigns (campaign_id,program_id,campaign_name,campaign_type,multiplier,bonus_points,start_date,end_date,target_segment) VALUES (?,?,?,?,?,?,?,?,?)`).run(uuidv4(),programId,name,type,mult,bonus,start,end,seg);
  console.log('✅ 4 campaigns');

  // 500 customers
  const cities = ['Mumbai','Delhi','Bangalore','Chennai','Pune','Hyderabad','Kolkata','Ahmedabad'];
  const cats   = ['grocery','electronics','fashion','food','travel'];
  const fnames = ['Aarav','Priya','Rohit','Sneha','Vijay','Anita','Ramesh','Kavya','Suresh','Deepa','Arjun','Meena','Kiran','Pooja','Raj'];
  const lnames = ['Sharma','Patel','Singh','Mehta','Gupta','Joshi','Kumar','Verma','Nair','Reddy','Shah','Pillai','Iyer','Chauhan','Rao'];

  const ins = db.prepare(`INSERT INTO customers (customer_id,program_id,name,email,age,gender,city,annual_spend,total_points,visits,last_purchase,birthday,preferred_category,tier_id,segment) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

  // Use transaction wrapper
  const insertMany = db.transaction(() => {
    for (let i = 0; i < 500; i++) {
      const fn = fnames[i % fnames.length], ln = lnames[i % lnames.length];
      const name = `${fn} ${ln} ${i+1}`;
      const email = `${fn.toLowerCase()}${i}@example.com`;
      const age = 20 + (i % 40);
      const gender = i % 2 === 0 ? 'M' : 'F';
      const city = cities[i % cities.length];
      const annualSpend = Math.round((Math.pow(Math.random(), 1.5)) * 150000);
      const visits = Math.floor(annualSpend / 3000) + (i % 5);
      const daysAgo = Math.floor(Math.random() * 365);
      const lp = new Date(Date.now() - daysAgo*86400000).toISOString().split('T')[0];
      const bday = `${2024-age}-${String((i%12)+1).padStart(2,'0')}-15`;
      const cat = cats[i % cats.length];
      const pts = Math.floor(annualSpend / 100 * 10);
      let tierId = tierIds['Silver'];
      if (annualSpend >= 100000) tierId = tierIds['Diamond'];
      else if (annualSpend >= 50000) tierId = tierIds['Platinum'];
      else if (annualSpend >= 20000) tierId = tierIds['Gold'];
      let seg = 'new';
      if (annualSpend > 80000) seg = 'vip';
      else if (daysAgo > 180) seg = 'lost';
      else if (daysAgo > 90) seg = 'inactive';
      else if (visits > 15) seg = 'frequent';
      else if (visits > 5) seg = 'occasional';
      ins.run(uuidv4(),programId,name,email,age,gender,city,annualSpend,pts,visits,lp,bday,cat,tierId,seg);
    }
  });
  insertMany();
  console.log('✅ 500 sample customers');
  console.log('\n🎉 Done!  Login: demo@acme.com / demo1234\n');
};

seed().catch(err => { console.error(err); process.exit(1); });
