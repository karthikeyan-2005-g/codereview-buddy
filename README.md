# CodeReview Buddy

A full-stack peer code snippet and pull request review hub built with **Django REST Framework**, **PostgreSQL**, **SimpleJWT**, and **React (Vite)**.

---

## Features

- **JWT Authentication & Profiles** — Register, Login, automatic token refresh via Axios interceptors, Logout with refresh-token blacklisting, protected routes, and a Profile page listing authored submissions and reviews given.
- **Submission Feed** — Browse code snippets and pull requests with live search, language filter, status badges (`OPEN`, `IN_REVIEW`, `RESOLVED`), review score averages, and comment counts.
- **New Submission Form** — Submit code snippets with language selection, description/review goals, and optional GitHub PR URL.
- **Split-Pane Review Workspace**
  - **Left Pane (`CodeViewer.jsx`):** Line-numbered, PrismJS syntax-highlighted viewer with copy support. Click any line number to attach an inline comment directly below that line.
  - **Right Pane:** Tabbed view for **Threaded Inline Comments** (nested replies, line-jump badges, Open/Resolved filtering, Mark Resolved/Reopen toggle) and **Structured Rubric Scoring** (1–5 scores for Readability, Performance, and Security + summary feedback with average bars).
- **Seeded Sample Data** — Management command `seed_data` populates 3 demo users and 3 code submissions (Python, JavaScript, SQL) complete with rubrics and nested inline comments.

---

## Project Structure

```text
codereview-buddy/
├── backend/
│   ├── codereview_buddy/   # Django project settings & URLs
│   ├── api/                # Models, serializers, views, permissions, tests, seed_data
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios client + interceptors, auth & submissions modules
│   │   ├── components/     # CodeViewer, RubricForm, RubricSummary, CommentThread, etc.
│   │   ├── context/        # AuthContext
│   │   ├── pages/          # AuthPage, FeedPage, NewSubmissionPage, ReviewWorkspace, ProfilePage
│   │   └── utils/          # Language metadata & date formatting
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
└── README.md
```

---

## Prerequisites

- **Python 3.11+**
- **Node.js 18+** & **npm**
- **PostgreSQL 14+** (recommended for production/standard development; optional `USE_SQLITE=True` fallback is included for quick local exploration)

---

## 1. Backend Setup (Django + PostgreSQL)

### Create the PostgreSQL database

Open `psql` or pgAdmin and run:

```sql
CREATE DATABASE codereview_buddy;
```

### Install dependencies and configure environment

```powershell
cd backend

# Create virtual environment (already created if generated in workspace)
python -m venv venv

# Activate virtual environment (Windows PowerShell)
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
# source venv/bin/activate

# Install packages
pip install -r requirements.txt

# Copy environment template and update DB credentials
Copy-Item .env.example .env
# Edit .env with your PostgreSQL DB_USER / DB_PASSWORD / DB_PORT
```

> **Quick test without PostgreSQL:** Set `USE_SQLITE=True` in `backend/.env` to use a local SQLite file immediately.

### Run migrations, seed sample data, and start the server

```powershell
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

The API will run at `http://127.0.0.1:8000/api/`.

### Demo Accounts (created by `seed_data`)

| Username | Password |
| :--- | :--- |
| `alice` | `BuddyPass123!` |
| `bob` | `BuddyPass123!` |
| `maya` | `BuddyPass123!` |

---

## 2. Frontend Setup (React + Vite)

Open a second terminal:

```powershell
cd frontend

# Install dependencies
npm install

# Optional: copy env example (defaults to http://127.0.0.1:8000/api)
Copy-Item .env.example .env

# Start Vite dev server
npm run dev
```

Open **http://localhost:5173** in your browser. CORS is pre-configured for both `http://localhost:5173` and `http://127.0.0.1:5173`.

---

## 3. REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register/` | Register a new user and return JWT tokens |
| `POST` | `/api/auth/login/` | Authenticate and return access + refresh JWT tokens |
| `POST` | `/api/auth/refresh/` | Refresh an expired access token |
| `POST` | `/api/auth/logout/` | Blacklist the refresh token and log out |
| `GET` | `/api/auth/me/` | Return profile, authored submissions, and reviews given |
| `GET` | `/api/submissions/` | List submissions (`?language=`, `?status=`, `?search=`, `?mine=true`) |
| `POST` | `/api/submissions/` | Create a new code submission |
| `GET` | `/api/submissions/<id>/` | Get full submission details with nested comments & rubrics |
| `PATCH` | `/api/submissions/<id>/` | Update submission status (author only) |
| `POST` | `/api/submissions/<id>/rubrics/` | Submit rubric scores (`unique_together` on submission + reviewer) |
| `PATCH` | `/api/submissions/<id>/rubrics/` | Update the authenticated reviewer's existing rubric |
| `POST` | `/api/submissions/<id>/comments/` | Create a line comment or nested reply (via `parent`) |
| `PATCH` | `/api/comments/<id>/resolve/` | Toggle or set `is_resolved` on a comment thread |

---

## 4. Verification Commands

Run backend automated tests:

```powershell
cd backend
.\venv\Scripts\python.exe manage.py test api
```

Build frontend production bundle:

```powershell
cd frontend
npm run build
```
