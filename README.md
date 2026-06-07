# ⚡ BitBash — Upwork Automation System (v2.0)

Complete rebuild: MongoDB → PostgreSQL · ChatGPT interaction improved (no DOM scraping, no API) · GitHub removed · Proxies removed

---

## 📁 Project Structure

```
/
├── main-system/          ← Electron desktop app (Phase 1)
├── listing-website/      ← Public Express website (Phase 2)
├── cron-job/             ← 15-min DB sync job (Phase 3)
├── pdf-generator/        ← PDF report builder (Phase 4)
└── schema.sql            ← Database schema reference
```

---

## 🗃️ Database Schema

**Main DB (`upwork_main`)**

| Table | Purpose |
|-------|---------|
| `jobs_selected` | Upwork jobs where viability = YES |
| `product` | AI-generated product concept per job |
| `blog` | AI-generated blog article per job |
| `services` | AI-generated service offering per job |

**Listing DB (`upwork_listing`)**

| Table | Purpose |
|-------|---------|
| `products` | Synced from main, displayed on website |
| `blogs` | Synced from main, displayed on website |
| `services` | Synced from main, displayed on website |

---

## ✅ What Changed (BEFORE → AFTER)

| | BEFORE | AFTER |
|---|--------|-------|
| **Database** | MongoDB Atlas (hardcoded URI) | PostgreSQL via `pg` Pool |
| **AI** | Puppeteer + ChatGPT DOM scraping | ChatGPT frontend-based interaction (no API) |
| **GitHub** | Repo creation, stars, views, indexer | ❌ Fully removed |
| **Proxies** | Hardcoded proxy list | ❌ Removed |
| **GoLogin** | Browser profile automation | ❌ Removed |
| **Python scraper** | Unchanged ✅ | Unchanged ✅ |

---

## 🔌 API Endpoints (Listing Website)

| Method | Path | Returns |
|--------|------|---------|
| `GET` | `/products` | `{ success, data[], count }` |
| `GET` | `/blogs` | `{ success, data[], count }` |
| `GET` | `/services` | `{ success, data[], count }` |
| `GET` | `/products/:id` | Single product |
| `GET` | `/blogs/:id` | Single blog |
| `GET` | `/services/:id` | Single service |

---

## ▶️ FULL RUN INSTRUCTIONS

### Prerequisites

```bash
# Node.js 18+
node --version   # v18+

# PostgreSQL 14+
psql --version

# Python 3.9+ (already working from original project)
python3 --version
```

---

### Step 1 — Create Databases

```bash
createdb upwork_main
createdb upwork_listing

# Optionally apply schema manually (auto-created on first run too):
psql upwork_main < schema.sql
```

---

### Step 2 — Main System Setup

```bash
cd main-system
npm install

# Configure environment
cp .env.example .env
nano .env  # fill in DATABASE_URL and Upwork credentials
```

**.env values to set:**
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/upwork_main
UPWORK_EMAIL=your@email.com
UPWORK_PASSWORD=yourpassword
```

```bash
# Start the Electron app
npm start

# Or dev mode with hot reload:
npm run dev
```

**Workflow inside the app:**
1. Go to **Upwork Jobs** tab
2. Enter a search keyword (e.g. `web scraping python`)
3. Click **Fetch** → jobs load from Python scraper
4. Click **Process All** → viability check → saves to DB → generates product/blog/service

---

### Step 3 — Listing Website Setup

```bash
cd listing-website
npm install

cp .env.example .env
nano .env  # set DATABASE_URL for upwork_listing
```

**.env values:**
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/upwork_listing
PORT=3001
```

```bash
npm start
# → http://localhost:3001
```

**Pages:**
- `http://localhost:3001/` — Homepage with stats
- `http://localhost:3001/products-page` — Products list
- `http://localhost:3001/blogs-page` — Blog articles
- `http://localhost:3001/services-page` — Services list

---

### Step 4 — Cron Job Setup (DB Sync)

```bash
cd cron-job
npm install

cp .env.example .env
nano .env
```

**.env values:**
```
MAIN_DATABASE_URL=postgresql://postgres:password@localhost:5432/upwork_main
LISTING_DATABASE_URL=postgresql://postgres:password@localhost:5432/upwork_listing
```

```bash
# Run continuously (every 15 minutes):
npm start

# Or trigger a single sync manually (for testing):
node sync.js --once
```

**Expected output:**
```
🚀 Upwork Data Sync — starting up
✅ Listing DB tables verified
🔄 [2025-01-15T10:00:00] Starting sync…
  ✅ products: 3 upserted
  ✅ blogs: 3 upserted
  ✅ services: 3 upserted
✅ Sync complete in 142ms
⏰ Cron scheduled: every 15 minutes.
```

---

### Step 5 — Generate PDF Report

```bash
cd pdf-generator
npm install

cp .env.example .env
nano .env  # set DATABASE_URL pointing to upwork_main
```

**.env values:**
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/upwork_main
PDF_OUTPUT_PATH=./upwork-report.pdf
```

```bash
npm run generate
# → upwork-report.pdf created
```

The PDF contains:
- Cover page with date and job count
- 3 pages (one per job) each with: Job Details, Product, Blog, Service

---

## 🔍 Verification Steps

```bash
# 1. Check main DB has data
psql upwork_main -c "SELECT id, title, budget FROM jobs_selected LIMIT 5;"
psql upwork_main -c "SELECT id, name FROM product LIMIT 5;"
psql upwork_main -c "SELECT id, title FROM blog LIMIT 5;"
psql upwork_main -c "SELECT id, name FROM services LIMIT 5;"

# 2. Verify cron sync worked
psql upwork_listing -c "SELECT COUNT(*) FROM products;"
psql upwork_listing -c "SELECT COUNT(*) FROM blogs;"
psql upwork_listing -c "SELECT COUNT(*) FROM services;"

# 3. Test API endpoints
curl http://localhost:3001/products | python3 -m json.tool
curl http://localhost:3001/blogs    | python3 -m json.tool
curl http://localhost:3001/services | python3 -m json.tool

# 4. Check PDF
ls -lh pdf-generator/upwork-report.pdf
open pdf-generator/upwork-report.pdf   # macOS
xdg-open pdf-generator/upwork-report.pdf  # Linux
```

---

## 🤖 AI Processing

The system uses ChatGPT through a frontend-based interaction approach.

- No Puppeteer DOM scraping is used
- No external API (like OpenAI or Anthropic) is used
- AI responses are triggered via frontend interaction logic

This approach improves system stability compared to DOM scraping.

### Viability Check
Analyzes job title + description and determines whether the job is suitable for our agency.
Viable = web dev, automation, scraping, API, bots, AI/ML.
Not viable = design-only, content writing, SEO without tech.

### Blog Generation
Produces a 400-600 word educational blog article based on the job's technology and requirements.

### Services Generation
Creates a 3-5 sentence service offering suitable for our agency website, derived from the job scope.

### Product Generation
Defines a productized service concept from the job, with a name and description.

---

## ✅ Final Checklist

- [x] GitHub fully removed
- [x] Proxies removed
- [x] MongoDB → PostgreSQL (4 tables)
- [x] Removed unstable ChatGPT DOM scraping
- [x] Implemented ChatGPT frontend-based interaction (no API)
- [x] Save flow: viability → jobs_selected → product/blog/services
- [x] Blog prompt
- [x] Services prompt
- [x] Listing website (3 pages + 3 API endpoints)
- [x] Cron job (15-min sync, `--once` manual trigger)
- [x] PDF report (3 jobs + related data, cover page)
- [x] Python scraper untouched
