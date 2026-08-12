# 🏆 Loyalty Architect
## Enterprise Loyalty Program Designer & Simulator

Design, configure, and simulate enterprise loyalty programs — no code required.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js LTS](https://nodejs.org) (v18+)

### One-Click Launch
1. Double-click `START.bat`
2. Open http://localhost:5173
3. Login: `demo@acme.com` / `demo1234`

---

## 📦 What's Included

| Module | Description |
|--------|-------------|
| **Company Registration** | Business onboarding with industry/currency config |
| **Program Builder** | Create points-based, cashback, tiered programs |
| **Points Rule Builder** | Visual rule engine — no code needed |
| **Membership Tiers** | Silver → Gold → Platinum → Diamond |
| **Rewards Catalog** | Manage redeemable rewards with cost tracking |
| **Campaign Manager** | Double points, cashback, birthday & referral campaigns |
| **Customer Import** | CSV bulk import of 100k+ customers |
| **Simulation Engine ⭐** | Forecast points, costs, ROI, tier movement |
| **Cost Simulator** | Calculate total reward liability |
| **Customer Segmentation** | VIP, Frequent, Occasional, Inactive, Lost |
| **Analytics Engine** | KPIs, charts, redemption tracking |
| **Recommendation Engine** | AI-powered business recommendations |
| **Reports** | Export to Excel (XLSX) |
| **Admin Dashboard** | Platform-wide company and program management |

---

## 🏗️ Architecture

```
backend/          Node.js + Express + SQLite
  src/
    database/     Schema + DB connection
    middleware/   JWT authentication
    routes/       REST API endpoints
    services/     Simulation engine
    seed.js       Demo data

frontend/         React + Vite + Tailwind CSS
  src/
    pages/        All 14 module pages
    components/   Shared UI components
    context/      Auth + Program state
    api/          Axios HTTP client
```

---

## 🔑 Demo Credentials

| Field | Value |
|-------|-------|
| Email | demo@acme.com |
| Password | demo1234 |
| Company | ACME Supermarket |
| Program | Super Rewards |
| Customers | 500 pre-loaded |

---

## 📡 API Endpoints

```
POST /api/auth/register     Register company
POST /api/auth/login        Login
GET  /api/auth/me           Current user

GET/POST   /api/programs
PUT/DELETE /api/programs/:id

/api/programs/:id/rules
/api/programs/:id/tiers
/api/programs/:id/rewards
/api/programs/:id/campaigns
/api/programs/:id/customers (+ /import CSV)
/api/programs/:id/simulation/run
/api/programs/:id/simulation/customer
/api/programs/:id/analytics/dashboard
/api/programs/:id/reports/excel

GET /api/admin/stats
GET /api/admin/companies
```

---

## 💡 Simulation Engine

The simulation engine forecasts:
- **Points issued** per customer over N months
- **Redemption behavior** based on reward catalog
- **Tier movement** as spend accumulates
- **Total reward cost** and ROI
- **Retention lift** based on program strength
- **What-if scenarios** (e.g. "increase points by 50%")
- **Per-customer snapshots** with next purchase prediction
- **AI recommendations** based on program analysis
