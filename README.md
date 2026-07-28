# 🛡️ Fidato Dashboard

**A cybersecurity operations dashboard that turns your IT security reports into actionable, visual intelligence — powered by local AI.**

Fidato Dashboard is built for managed IT service providers (MSPs) who need to track the security posture of multiple client companies. Instead of manually reading through pages of PDF reports every month, simply upload them here and get interactive charts, searchable tables, and an AI chatbot that answers questions about your data — all running locally on your machine, so nothing ever leaves your network.

---

## ✨ What Can It Do?

| Feature | Description |
|---|---|
| **📤 Smart Upload** | Drag & drop PDF, Excel, or JSON files. The system automatically extracts company names, assets, users, and security metrics. |
| **📊 Security Dashboard** | Visual breakdown of threats, patch status, phishing training results, and backup health — with charts, KPIs, and searchable tables. |
| **💻 Asset Tracking** | Full device inventory with End-of-Life (EOL) risk scoring. See which devices are approaching end-of-support at a glance. |
| **👥 User Management** | Directory of all users with sign-in status, assigned products, and anomaly detection for unusual access patterns. |
| **🤖 AI Query** | Ask natural language questions like *"How many high-risk assets do we have?"* and get answers grounded in your actual data. |
| **🏢 Multi-Company** | Manage multiple client companies from one dashboard. Upload reports for different clients and switch between them with a dropdown. |
| **🌗 Dark / Light Mode** | Toggle between a sleek dark theme and a clean light theme. Your preference is saved automatically. |

---

## 🚀 Getting Started

### Prerequisites

You only need one thing installed:

- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** (includes Docker Compose)

That's it. Everything else — the backend, frontend, database, and AI models — runs inside containers.

### Quick Start

**1. Clone the repository:**

```bash
git clone https://github.com/prakharagnihotri/fidato-dashboard.git
cd fidato-dashboard
```

**2. Start everything with one command:**

```bash
docker-compose up --build -d
```

This starts three services:
- 🌐 **Web UI** at [http://localhost:3000](http://localhost:3000)
- ⚙️ **API Server** at [http://localhost:8000](http://localhost:8000)
- 🧠 **AI Engine (Ollama)** at [http://localhost:11434](http://localhost:11434)

> **First run?** The AI engine will automatically download the required models (~4 GB). This happens once in the background — the dashboard is usable immediately, but AI queries will work after the download completes.

**3. Open your browser:**

Go to **[http://localhost:3000](http://localhost:3000)** and you're in!

### Stopping the Dashboard

```bash
docker-compose down
```

To also remove all stored data (database, vector store, models):

```bash
docker-compose down -v
rm -rf chroma_db ollama_data fidato.db
```

---

## 📖 How to Use It

### Step 1: Upload Your Reports

1. Click **Upload** in the sidebar.
2. Leave the "Target Company" field **empty** if your PDF already contains the company name (most do — it's parsed automatically from "Prepared for: ..." text inside the PDF).
3. Drag and drop your files into the upload zone, or click to browse.
4. You can upload multiple files at once — they'll be processed one at a time to avoid errors.

**Supported file types:**
- `.pdf` — IT security & operations reports (EDR, Patch, Phishing, Backup, SOC, compiled reports)
- `.xlsx` — Excel files with "Asset List" and/or "User List" sheets
- `.json` — JSON files with asset/user arrays

### Step 2: Explore the Dashboard

Once your data is uploaded, click **Dashboard** in the sidebar. You'll see one of two views:

**If you uploaded security operations PDFs:**
- A tabbed interface with **Threats & SOC**, **Patch Management**, **Phishing Training**, and **Backups**
- Each tab has KPI cards, charts, and detailed searchable tables

**If you uploaded asset/user spreadsheets:**
- KPI cards for total assets, active users, high-risk devices, and anomalies
- Pie chart of device types and bar chart of EOL risk levels
- A table of high-risk assets approaching end-of-life

### Step 3: Browse Assets & Users

- **Assets** page — Full device inventory sorted by EOL risk. Color-coded badges show risk level (🔴 High, 🟡 Medium, 🟢 Low).
- **Users** page — Searchable user directory with sign-in status and product assignments.

### Step 4: Ask the AI

Go to **AI Query** and type questions in plain English:

- *"How many total assets are there?"*
- *"Which users have anomalous access patterns?"*
- *"Tell me about the backup status"*
- *"What's the phishing fail rate?"*

The AI uses only your uploaded data to answer — it never makes things up. If it doesn't have the data, it'll say so.

### Step 5: Manage Your Data

On the **Upload** page, scroll down to see your upload history. You can:
- View what was extracted from each file (assets added, users added)
- Delete individual datasets (this also removes associated assets, users, and reports)

Use the **company selector** in the sidebar to switch between different client companies.

---

## 🏗️ Project Structure

```
fidato-dashboard/
│
├── backend/                  # Python FastAPI backend
│   ├── main.py               # REST API endpoints (ingest, assets, users, analysis, query)
│   ├── models.py             # SQLModel database schema (Asset, User, Dataset, CompanyReport)
│   ├── ingestion.py          # PDF/Excel/JSON parsing engine with smart section detection
│   ├── analysis.py           # Data analysis with Pandas + anomaly detection (Isolation Forest)
│   ├── requirements.txt      # Python dependencies
│   └── Dockerfile
│
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx           # Router setup
│   │   ├── Layout.jsx        # Main layout — sidebar, company selector, upload queue
│   │   └── pages/
│   │       ├── Dashboard.jsx # Multi-tab dashboard with charts and KPIs
│   │       ├── Assets.jsx    # Asset inventory with EOL risk badges
│   │       ├── Users.jsx     # User directory with search
│   │       ├── Upload.jsx    # Drag-and-drop upload with progress tracking
│   │       └── AIQuery.jsx   # Chat-style AI query interface
│   ├── package.json
│   └── Dockerfile
│
├── rag/                      # RAG (Retrieval-Augmented Generation) engine
│   └── engine.py             # LlamaIndex + ChromaDB + Ollama integration
│
├── reports/                  # Reference reports for fallback PDF parsing
├── docker-compose.yml        # Multi-container orchestration
└── README.md                 # You are here!
```

---

## 🔧 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, TailwindCSS, Recharts, React Dropzone, React Router |
| **Backend** | FastAPI, Uvicorn, SQLModel (SQLAlchemy + Pydantic) |
| **Database** | SQLite (WAL mode for concurrent reads) |
| **AI / RAG** | Ollama (local LLM server), Mistral 7B, Nomic Embed Text, LlamaIndex, ChromaDB |
| **Deployment** | Docker, Docker Compose, Nginx |

### Why Local AI?

This is a cybersecurity platform. The data includes device inventories, employee emails, vulnerability statuses, and backup configurations. Sending this to cloud AI services would be a compliance risk. Everything runs locally — **zero data leaves your machine**.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ingest` | Upload and parse a file |
| `POST` | `/api/cancel-job` | Cancel an in-progress upload |
| `GET` | `/api/datasets` | List all uploaded datasets |
| `DELETE` | `/api/datasets/{id}` | Delete a dataset and its data |
| `GET` | `/api/companies` | List all company names |
| `GET` | `/api/assets?company=X` | Get assets (optionally filtered by company) |
| `GET` | `/api/users?company=X` | Get users (optionally filtered by company) |
| `DELETE` | `/api/assets/{id}` | Delete a single asset |
| `DELETE` | `/api/users/{id}` | Delete a single user |
| `GET` | `/api/analysis?company=X` | Get analysis results + company reports |
| `POST` | `/api/query` | Ask a natural language question |

---

## 🐛 Troubleshooting

**Dashboard shows "Unable to load dashboard":**
- The API server might still be starting. Wait a few seconds and refresh.
- Check if the containers are running: `docker-compose ps`

**AI Query says "I don't have that data":**
- Make sure you've uploaded files first. The AI can only answer questions about ingested data.
- On first startup, the AI models take a few minutes to download. Check with: `docker-compose logs ollama`

**Upload fails with an error:**
- Make sure the file is a supported format (`.pdf`, `.xlsx`, `.json`).
- Check backend logs: `docker-compose logs api`

**Want a fresh start?**
```bash
docker-compose down
rm -rf chroma_db fidato.db fidato.db-wal fidato.db-shm
docker-compose up --build -d
```

---

## 📄 License

This project was built as an internal tool for Fidato Services during a summer internship.

---

Built with ❤️ using React, FastAPI, and local AI.
