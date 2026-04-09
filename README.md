# CleanSheet AI

A web app to upload, clean, analyze, and generate AI reports from Excel/CSV datasets.

**Tech stack:** Next.js 14 · TypeScript · TailwindCSS · Vercel

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm v9 or higher

Check your versions:

```bash
node -v   # should be >= 18
npm -v    # should be >= 9
```

---

## Local Setup

### 1. Install dependencies

```bash
cd cleansheet-ai
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in your values:

```env
# Required for AI Report tab
CURSOR_API_KEY=your_api_key_here

# Optional — change if using a different OpenAI-compatible provider
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-3.5-turbo
```

> **Note:** The app works without `CURSOR_API_KEY`. Upload, clean, and analysis features are fully functional. Only the AI Report tab requires a key.

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Testing the App

### Quick test with the included sample file

A sample CSV with intentional data quality issues is included at `public/sample-data.csv`.

**What to expect after uploading `sample-data.csv`:**

| Step | What happens |
|------|-------------|
| Upload | File is parsed, 15 rows detected |
| Clean | 1 empty row removed, 1 duplicate removed, whitespace trimmed, invalid email flagged, phone numbers normalized |
| Analysis | Stats shown: missing values in Email/Age/Salary columns highlighted |
| Cleaned Data tab | Red cells show invalid emails and non-numeric Age/Salary values |

**Steps:**
1. Go to [http://localhost:3000](http://localhost:3000)
2. Drag `public/sample-data.csv` onto the upload zone (or click to browse)
3. The app auto-processes: Upload → Clean → Analyze
4. You land on the **Cleaned Data** tab automatically
5. Blue banner shows all cleaning operations applied
6. Hover over red cells to see the validation error reason
7. Click **Export CSV** to download the cleaned file
8. Switch to **Analysis** tab to see column statistics
9. Switch to **AI Report** tab, click **Generate AI Report** (requires API key)

### Testing with your own files

- `.csv` files: any comma-separated file with a header row
- `.xlsx` files: first sheet is used
- Max file size: **5MB**

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Entry point
│   ├── layout.tsx                # Root layout
│   └── api/
│       ├── upload/route.ts       # POST /api/upload  — parse file
│       ├── clean/route.ts        # POST /api/clean   — clean data
│       ├── analyze/route.ts      # POST /api/analyze — compute stats
│       └── ai-report/route.ts   # POST /api/ai-report — AI analysis
├── components/
│   ├── MainApp.tsx               # State owner, orchestrates all steps
│   ├── DropZone.tsx              # Drag & drop upload UI
│   ├── DataTable.tsx             # Scrollable table with cell highlighting
│   ├── AnalysisPanel.tsx         # Stats cards + column detail table
│   └── AIReportPanel.tsx         # Prompt input + AI report display
├── lib/
│   ├── cleanData.ts              # 5-step cleaning pipeline
│   ├── analyzeData.ts            # Statistics computation
│   ├── detectColumnType.ts       # Column type detection (email/phone/number)
│   └── exportCsv.ts              # Client-side CSV download (Blob API)
└── types/index.ts                # Shared TypeScript types
```

---

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/upload` | Accept multipart form, parse CSV/XLSX, return rows as JSON |
| POST | `/api/clean` | Accept `{headers, rows}`, return cleaned data + change log |
| POST | `/api/analyze` | Accept `{headers, rows}`, return statistics |
| POST | `/api/ai-report` | Accept summary payload, call AI API, return report |

---

## Build for Production

```bash
npm run build
npm start
```

---

## Deploy to Vercel

```bash
# Install Vercel CLI (once)
npm i -g vercel

# Deploy
vercel

# Set environment variables on Vercel dashboard:
# Settings → Environment Variables → Add CURSOR_API_KEY
```

Or connect your GitHub repo to [vercel.com](https://vercel.com) for automatic deployments.

---

## Troubleshooting

**`Error: Cannot find module 'xlsx'`**
→ Run `npm install` again. Make sure `xlsx` is in `node_modules`.

**Upload fails with "Server error"**
→ Check the terminal where `npm run dev` is running for the full error.

**AI Report returns "API key not configured"**
→ Make sure `CURSOR_API_KEY` is set in `.env.local` and restart the dev server (`Ctrl+C` then `npm run dev`).

**AI Report returns "Cannot reach AI API" / `ENOTFOUND`**
→ The `AI_BASE_URL` in your `.env.local` points to a hostname that does not exist or is unreachable.
Valid options:
```env
AI_BASE_URL=https://api.openai.com/v1        # OpenAI
AI_BASE_URL=https://openrouter.ai/api/v1     # OpenRouter (free tier available)
AI_BASE_URL=https://api.groq.com/openai/v1   # Groq (free tier, fast)
AI_BASE_URL=http://localhost:11434/v1         # Ollama (local)
```
After editing `.env.local`, restart the dev server.

**File not accepted**
→ Only `.csv`, `.xlsx`, and `.xls` files under 5MB are supported.
