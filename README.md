# TimeTable Genie

Automated academic timetable scheduling web application built with **Flask**, **Bootstrap 5**, **Supabase PostgreSQL** (Stage 2), and **Google OR-Tools CP-SAT**.

## Implemented Features (Stages 1–18)

- **Foundation & Design System:** Flask Blueprint architecture, Bootstrap 5 responsive UI (`#1769D2`, `#F3F6FA`, `#172B4D`), collapsible mobile navigation.
- **Supabase PostgreSQL & Auth:** Full relational schema with Row Level Security (RLS), Supabase Auth login/logout, backend token verification, role-based redirects, and Admin-only account provisioning (`flask --app app.py bootstrap-admin`).
- **Admin Dashboard & Student Management:** Live Supabase KPIs, Chart.js analytics, notifications, student CRUD with Batch/Division relationships, search/filter/sort/pagination, and CSV import/export.
- **Academic Setup & OR-Tools CP-SAT Solver:** Faculty, subjects, rooms/labs, curriculum mappings, automatic period/break generation, and Google OR-Tools CP-SAT weekly timetable generation with clash prevention, workload balancing, and unscheduled diagnostics.
- **Timetable Studio & Leave/Proxy Management:** Hard-constraint-validated period moving, locking/unlocking, undo snapshots, version approval/publishing, teacher leave requests, affected class detection, and qualified proxy recommendations with notifications.
- **Teacher Portal, OpenCV Attendance & Pandas Reports:** Teacher-scoped dashboard, free periods, manual attendance with correction history, consent-based OpenCV face recognition (with teacher review and manual fallback), and Pandas CSV report exports.

## Documentation

- [docs/project_structure.md](docs/project_structure.md) — Full directory layout and architectural overview
- [docs/supabase_setup.md](docs/supabase_setup.md) — Supabase PostgreSQL schema, RLS, and `.env` setup guide
- [docs/deployment.md](docs/deployment.md) — Production Flask + Gunicorn + Supabase deployment instructions

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Bootstrap 5
- **Backend:** Python Flask (Blueprint architecture)
- **Database:** Supabase PostgreSQL (`database/001_schema.sql`, `database/002_rls_policies.sql`, `database/003_seed_roles.sql`)
- **Timetable Solver:** Google OR-Tools CP-SAT (stubbed for a later stage)

## Design System

| Token | Value | Usage |
| :--- | :--- | :--- |
| Primary Blue | `#1769D2` | Brand mark, active sidebar links, primary buttons, accents |
| Background | `#F3F6FA` | Page background, table headers |
| Text | `#172B4D` | Primary headings and body copy |

## Quick Start

1. **Create and activate a virtual environment:**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

2. **Install dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```
   *(For Stage 1 local UI/Flask testing only, `Flask`, `python-dotenv`, and `pytest` are required.)*

3. **Bootstrap the initial Admin account (once `.env` is configured):**
   ```powershell
   flask --app app.py bootstrap-admin
   ```

4. **Run the Flask application:**
   ```powershell
   python app.py
   ```
   Then open `http://127.0.0.1:5000` in your browser:
   - `/login` — Common sign-in page (redirects automatically to Admin or Teacher dashboard based on database role)
   - `/admin/dashboard` — Admin Panel (Admin role required)
   - `/admin/users` — Create Teacher & additional Admin accounts (Admin role required)
   - `/teacher/dashboard` — Teacher Panel (Teacher role required)
   - `/health` — Health check endpoint

4. **Run tests:**
   ```powershell
   pytest
   ```

## Documentation

- [docs/project_structure.md](docs/project_structure.md) — Full directory layout and architectural overview
- [docs/supabase_setup.md](docs/supabase_setup.md) — Supabase PostgreSQL schema, RLS, and `.env` setup guide
