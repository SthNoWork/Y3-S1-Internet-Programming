# Project Setup & Development Environment Guide

This guide details how to clone, configure, and run **Paw Finder** on a new machine or laptop from scratch.

---

## 1. Repository Layout

```text
animal-adoption/
├── web/                  # Vue 3 + Vite + Pinia frontend (:5173)
├── api/                  # NestJS + Prisma ORM backend (:3000)
├── docs/                 # ERD, API contract, milestone explanations
├── MD/                   # Study guides & course notes
├── docker-compose.yml    # PostgreSQL 16 container (:5432)
└── start-dev.ps1         # Root script: starts & awaits DB -> API -> Web
```

---

## 2. Prerequisites to Install

| Tool | Recommended Version | Check Command | Download Link |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>= 22.18` or `>= 24.12` (LTS) | `node -v` | [nodejs.org](https://nodejs.org/) |
| **npm** | `>= 10.x` | `npm -v` | Bundled with Node |
| **Docker Desktop** | Latest (WSL2 engine on Windows) | `docker --version` | [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) |
| **Git** | Latest | `git --version` | [git-scm.com](https://git-scm.com/) |

> [!IMPORTANT]
> Make sure Docker Desktop is **running** in the background before starting the database or running migrations.

---

## 3. Clone & Configure `.env` Files

Because `.env` files are ignored by Git (`.gitignore`), create each layer's `.env` on a new machine by copying its section from the root [`.env.example`](.env.example):

```powershell
git clone <your-repo-url>
cd animal-adoption
```

1. **Root `.env`** (Docker PostgreSQL) — copy Section 1 (`DATABASE / DOCKER`) from `.env.example`.
2. **`api/.env`** (NestJS + Prisma) — copy Section 2 (`API / NESTJS`) from `.env.example`.
3. **`web/.env`** (Vue + Vite) — copy Section 3 (`WEB / VUE`) from `.env.example`.

---

## 4. Install Dependencies

```powershell
# 1. Frontend dependencies
cd web
npm install

# 2. Backend dependencies
cd ../api
npm install
cd ..
```

---

## 5. Start Database & Run Migrations / Seed (First Time)

```powershell
# Start PostgreSQL container
docker compose up -d

# Create tables & populate mock data
cd api
npx prisma migrate dev
npx prisma db seed
cd ..
```

*(Optional) Open Prisma Studio at `http://localhost:5555`:*
```powershell
cd api && npx prisma studio
```

---

## 6. Running the Entire Stack

### Option A: One Command (`start-dev.ps1`)
Starts PostgreSQL (waits for healthcheck), starts NestJS API (waits for `:3000`), then launches Vite (`:5173`):

```powershell
.\start-dev.ps1
```
*(Pass `-SkipDb` if PostgreSQL is already running.)*

### Option B: 3 Individual Plug-and-Play Scripts (Reads `.env` & Checks Connections)
- **Database:** `.\start-db.ps1` (starts Postgres, checks API status)
- **API:** `.\start-api.ps1` (checks port `3000`, DB, and Web status, then starts NestJS)
- **Web:** `.\start-web.ps1` (checks port `5173` and API status, then starts Vite)

### Option C: Manual Commands
- **Terminal 1 (Database):** `docker compose up -d`
- **Terminal 2 (API):** `cd api; npm run start:dev` (`http://localhost:3000`, Swagger at `/api/docs`)
- **Terminal 3 (Web):** `cd web; npm run dev` (`http://localhost:5173`)
