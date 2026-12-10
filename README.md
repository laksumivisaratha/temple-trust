# TempleTrust — Temple Donation Transparency & Financial Management Platform

**TempleTrust** is a full-stack web application designed to bring verifiable financial transparency to temple donations, festival contributions, vendor expenses, and monthly financial reporting.

> **Disclaimer:** Published figures reflect recorded and verified platform transactions and are not automatically an independently certified statutory audit.

---

## Key Features & Roles

### 1. Devotee
- Register and log in securely with JWT authentication.
- Browse the Temple Directory with live verified balances and active festival campaigns.
- Donate via **Razorpay Test Mode** with backend HMAC-SHA256 signature verification, duplicate payment prevention, and optional **Anonymous Donation** privacy protection.
- Download official **PDF Donation Receipts** with unique reference IDs (`TT-DON-...`).
- View personal donation history, festival contributions, approved expenses, and monthly financial statements.

### 2. Temple Administrator
- Manage temple profiles, festival campaigns, users/roles, and public monthly financial reports.
- Submit expenses with supporting vendor bills/invoices (`PDF/JPG/PNG/WEBP` via Multer).
- **Dual-Control Expense Approval:** An administrator **cannot** approve or reject their own expense submission—a second authorized administrator must verify the bill before it enters the public transparency ledger.

### 3. Auditor
- Strict **read-only** financial oversight portal.
- Inspect verified, pending, and rejected transactions along with uploaded bill documents.
- Run automated **Discrepancy Checks** (missing bills, high-value pending expenses, festival fund deficits, balance verification) and export **Audit Reports (PDF & CSV)**.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Framer Motion, Recharts, Lucide React, Axios
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, JWT, bcryptjs, Multer, PDFKit, Razorpay SDK, Helmet, CORS, Express Rate Limit
- **Deployment:** Vercel (Frontend), Render (Backend), MongoDB Atlas (Database)

---

## Project Structure

```text
temple/
├── backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Auth, Temples, Donations, Expenses, Festivals, Reports, Dashboard
│   ├── middleware/      # JWT auth, RBAC, Multer upload validation, error handling
│   ├── models/          # User, Temple, Donation, Expense, Festival, FestivalContribution, FinancialReport, AuditLog
│   ├── routes/          # Express REST API routers
│   ├── services/        # Razorpay verification, PDFKit generation, Financial balance engine
│   ├── utils/           # Seed script, audit logger, reference ID generator
│   ├── uploads/         # Uploaded expense supporting bills
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, Footer, Logo, TempleIllustration, UIPrimitives, ProtectedRoute
│   │   ├── context/     # AuthContext
│   │   ├── layouts/     # MainLayout
│   │   ├── pages/       # Landing, Temples, Donate, Transparency, Expenses, Festivals, Reports, Profile, Admin, Auditor
│   │   ├── services/    # Axios API client & authenticated file downloader
│   │   └── utils/       # Formatters & constants
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── postman/
│   ├── TempleTrust.postman_collection.json
│   └── TempleTrust.postman_environment.json
├── render.yaml
└── README.md
```

---

## Local Development Setup

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your MONGODB_URI, JWT_SECRET, FRONTEND_URL, and Razorpay test keys
npm install
npm run seed   # Seeds demo temples, festivals, donations, expenses, bill PDFs, and role accounts
npm run dev
```
Backend runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### Seeded Demo Accounts (Password: `Password@123`)
| Role | Email | Notes |
| --- | --- | --- |
| Primary Admin | `admin@templetrust.org` | Can submit expenses, manage temples/festivals/reports |
| Secondary Admin | `trustee@templetrust.org` | Can approve/reject expenses submitted by `admin@templetrust.org` |
| Auditor | `auditor@templetrust.org` | Read-only oversight, discrepancy scan, audit PDF/CSV |
| Devotee | `devotee@templetrust.org` | Online donations, PDF receipts, profile history |

---

## REST API Documentation

### Authentication
- `POST /api/auth/register` — Register devotee account
- `POST /api/auth/login` — Authenticate and receive JWT Bearer token
- `GET /api/auth/profile` — Get current user profile (`Bearer TOKEN`)
- `PUT /api/auth/profile` — Update name/phone
- `PUT /api/auth/change-password` — Change password
- `GET /api/auth/users` — List users (`admin`, `auditor`)
- `PUT /api/auth/users/:id` — Update user role/status (`admin`)

### Temples
- `GET /api/temples` — List temples with search, location filter, pagination, and live balance summary
- `GET /api/temples/:id` — Single temple profile, financial summary, festivals, and approved expenses
- `POST /api/temples` — Create temple (`admin`)
- `PUT /api/temples/:id` — Update temple (`admin`)
- `DELETE /api/temples/:id` — Delete or safely deactivate temple (`admin`)

### Donations & Receipts
- `POST /api/donations` / `POST /api/donations/create-order` — Initiate Razorpay order (creates `pending` record)
- `POST /api/donations/verify` — Verify Razorpay HMAC-SHA256 signature and confirm donation
- `POST /api/donations/sandbox-complete` — Test-mode signed verification (active only with demo keys)
- `POST /api/donations/mark-failed` — Record failed gateway attempt without inflating totals
- `GET /api/donations` — Public verified donations (anonymized) or privileged full filter
- `GET /api/donations/my-donations` — Logged-in devotee's personal donations
- `GET /api/donations/:id` — Donation details
- `GET /api/donations/:id/receipt` — Download PDF receipt (`verified` donations only)

### Expenses
- `POST /api/expenses` — Submit expense with `billDocument` file upload (`admin`)
- `GET /api/expenses` — Approved expenses (public) or all statuses (`admin`, `auditor`)
- `PUT /api/expenses/:id/approve` — Approve pending expense (`admin`, cannot be submitter)
- `PUT /api/expenses/:id/reject` — Reject pending expense with remarks (`admin`, cannot be submitter)
- `GET /api/expenses/bill/:filename` — Download/view supporting invoice file

### Festivals
- `GET /api/festivals` — List festival campaigns with collected, spent, and remaining balance
- `GET /api/festivals/:id` — Festival ledger, donor records, and approved festival expenses
- `POST /api/festivals` — Create festival campaign (`admin`)
- `PUT /api/festivals/:id` — Update festival campaign (`admin`)
- `GET /api/festivals/my-contributions` — Authenticated devotee's festival contributions

### Financial Reports & Dashboards
- `GET /api/dashboard/overview` — Landing & overview real-time metrics
- `GET /api/dashboard/donations` — Donation analytics (purpose, festival, monthly trend)
- `GET /api/dashboard/expenses` — Expense analytics
- `GET /api/reports/summary` — Financial Transparency Dashboard data (`Recorded Balance = Verified Donations - Approved Expenses`)
- `GET /api/reports/monthly?month=12&year=2026&templeId=all` — Monthly statement preview
- `POST /api/reports/monthly` — Publish & save monthly report snapshot (`admin`)
- `GET /api/reports/download?format=pdf|csv&month=12&year=2026` — Download monthly statement
- `GET /api/reports/audit-logs` — Financial audit trail (`admin`, `auditor`)
- `GET /api/reports/audit-check` — Discrepancy verification (`admin`, `auditor`)
- `GET /api/reports/audit-download?format=pdf|csv` — Download audit report (`admin`, `auditor`)

---

## Postman Testing & MongoDB Verification

1. Import `postman/TempleTrust.postman_collection.json` and `postman/TempleTrust.postman_environment.json` into Postman.
2. Select the **TempleTrust Environment** and set `BASE_URL` (e.g., `http://localhost:5000`).
3. Run requests in folder order (`01` through `05`):
   - Login requests automatically store `TOKEN`, `ADMIN_TOKEN`, `ADMIN2_TOKEN`, and `AUDITOR_TOKEN`.
   - `List Temples` stores `TEMPLE_ID`, `Create Donation Order` stores `DONATION_ID` & `ORDER_ID`, `Submit Expense` stores `EXPENSE_ID`.
   - Negative tests verify: `401` unauthenticated access, `403` devotee trying to create temple, `400` tampered Razorpay signature, `409` duplicate payment verification, `403` admin self-approving own expense, and `403` auditor write restriction.
4. **MongoDB Verification:** In MongoDB Atlas Data Explorer (database `templetrust`), confirm:
   - `donations` has `paymentStatus: "verified"` only for signature-verified records and `pending`/`failed` records are excluded from `financialreports` and dashboard totals.
   - `expenses` tracks `submittedBy`, `verifiedBy` (distinct user ObjectId), and `verificationDate`.
   - `auditlogs` logs every registration, donation verification, expense approval/rejection, and report publication.

---

## Deployment Instructions

### Backend on Render
1. Push the repository to GitHub (`.gitignore` prevents `.env` from being committed).
2. On Render, create a new **Web Service** (or use `render.yaml` Blueprint) with Root Directory `backend`.
3. Set Build Command `npm install` and Start Command `npm start`.
4. Configure Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `FRONTEND_URL=https://<your-vercel-app>.vercel.app`
   - `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (Razorpay test keys)

### Frontend on Vercel
1. Import the repository on Vercel and set the **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. `frontend/vercel.json` is already configured for React Router SPA fallback rewrites.
4. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
5. Redeploy and verify CORS origin matches `FRONTEND_URL` on Render.
