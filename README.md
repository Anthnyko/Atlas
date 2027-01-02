# 🌍 Atlas

[![CI](https://github.com/Anthnyko/Atlas/actions/workflows/ci.yml/badge.svg)](https://github.com/Anthnyko/Atlas/actions/workflows/ci.yml)

Atlas is a full-stack spaced-repetition learning app for creating decks, managing cards, and building a consistent study practice.

Instead of reviewing every card on a fixed schedule, Atlas schedules each review with the SM-2 algorithm — cards you remember easily come back less often, and cards you struggle with come back sooner.

**Live demo:** [flashcards-frontend-4k0c.onrender.com](https://flashcards-frontend-4k0c.onrender.com) · **API:** [flashcards-syn5.onrender.com](https://flashcards-syn5.onrender.com) · **API docs:** [flashcards-syn5.onrender.com/docs](https://flashcards-syn5.onrender.com/docs)

> [!NOTE]
> The live demo is hosted on Render. If it has been idle, the first load can take a little while to wake up, give it a minute and refresh before assuming it is broken.


<p>
  <img src="docs/study-session-cropped.png" alt="Atlas study session with a revealed answer and grading buttons" width="500">
</p>

<p>
  <img src="docs/dashboard-cropped.png" alt="Atlas dashboard showing the Demo Deck" width="500">
</p>



## ✨ Features

- Account registration and JWT-based authentication

- Deck and card creation, editing, and deletion

- Tags and search across cards, decks, and tags

- Spaced-repetition study sessions with progress tracking

- PostgreSQL persistence and Alembic database migrations

- Responsive React interface

## 🛠️ Tech stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, Axios

- Backend: FastAPI, SQLAlchemy, Alembic

- Database: PostgreSQL

- Development environment: Docker Compose

- Testing: Pytest (backend), Vitest and Testing Library (frontend)

## 🧠 How the scheduling works

Atlas uses the SuperMemo SM-2 algorithm, implemented in `backend/app/core/scheduler.py`.

When you finish a card, you rate how well you remembered it on a scale of 0 to 5:

- A rating below 3 counts as a lapse. Your repetitions reset to 0 and the card is scheduled again in 1 day.

- A rating of 3 or higher counts as a successful recall. The interval grows: 1 day after the first successful review, 6 days after the second, and then the previous interval multiplied by your ease factor.

- Your ease factor starts at 2.5 and adjusts with each rating. It never drops below 1.3, so a difficult card comes back more often without collapsing to daily reviews forever.

Study sessions serve cards due first, ordered by next review date, and then cards you have never seen. Progress for a deck is reported as total, due, new, and completed cards.

## 🚀 Getting started

### 📋 Prerequisites

For the Docker setup, you only need:

- Docker with Docker Compose

For local development without Docker, you also need:

- Python 3.11

- Node.js 20

- PostgreSQL 15, or another PostgreSQL database you can connect to

### 🐳 Quick start with Docker Compose

1. Clone the repository and move into it:

   ```bash
   git clone https://github.com/Anthnyko/Atlas.git
   cd Atlas
   ```

2. Create the environment files described in [Environment variables](#environment-variables) below. At a minimum, Docker Compose expects a `.env` file in the project root and `backend/.env.local`. The local values in that section are enough to run the app on your own machine.

3. Start the stack:

   ```bash
   docker compose up --build
   ```

   The backend container runs `alembic upgrade head` before starting, so database migrations are applied automatically on boot. The database container has to pass its health check before the backend starts.

4. Open the app:

   | Service | URL |
   | --- | --- |
   | Frontend | http://localhost:5173 |
   | Backend API | http://localhost:8000 |
   | API docs (Swagger UI) | http://localhost:8000/docs |
   | Health check | http://localhost:8000/health |
   | Database health check | http://localhost:8000/health/db |

   PostgreSQL is also exposed on `localhost:5432` if you want to inspect it with your own client.

5. Register an account from the frontend, create a deck, add some cards, and start a study session.

To stop the stack, press `Ctrl+C` and then run:

```bash
docker compose down
```

Your data is kept in the `postgres_data` volume. Add `-v` to that command only if you want to delete the database as well.

### 💻 Local development without Docker

Run the database, backend, and frontend in three terminals. You can run just PostgreSQL in Docker with `docker compose up db` and run the other two locally, which is usually the easiest local setup.

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

On Windows, activate the virtual environment with `.venv\Scripts\activate` instead.

Make sure the backend environment variables below are available before starting it — the app reads them from a `.env` file (see `backend/app/core/config.py`).

Frontend, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on http://localhost:5173 and expects the API at the address set in `VITE_API_URL`.

## 🔑 Environment variables

### ⚙️ Backend

These four variables are required. They are defined in `backend/app/core/config.py`, and there are no defaults — the backend will not start without them.

| Variable | What it is | Local example |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | See below |
| `JWT_SECRET` | Secret used to sign JWTs | Output of `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `JWT_ALGORITHM` | JWT signing algorithm: `HS256`, `HS384` or `HS512` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | How long a login token stays valid, in minutes | `30` |

For the Docker Compose setup, `DATABASE_URL` points at the database service in `docker-compose.yml`:

```text
DATABASE_URL=postgresql://postgres:password@db:5432/flashcards
```

Those credentials (`postgres` / `password`, database `flashcards`) are the local development values from `docker-compose.yml`. They are for running the app on your own machine only.

For local development without Docker, the host is normally `localhost` instead of `db`:

```text
DATABASE_URL=postgresql://postgres:password@localhost:5432/flashcards
```

Use your own `JWT_SECRET` and your own database credentials anywhere outside local development, and never commit a production secret or a production database URL.

In the Docker setup, Compose loads environment from `./.env` in the project root and from `./backend/.env.local`. Keep the four required variables available in one of those files before you run `docker compose up`.

### 🎨 Frontend

| Variable | What it is | Local value |
| --- | --- | --- |
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:8000` |

This is set in `frontend/.env.local` for local development. No `.env` file is committed, so in production set it as an environment variable on the frontend service. Vite reads it at build time, so rebuild after changing it.

## 🔌 API overview

The API is a FastAPI application. The interactive documentation at `/docs` is the full reference — this is a summary of the route groups mounted in `backend/app/main.py`.

| Prefix | What it covers |
| --- | --- |
| `/auth` | Register, log in, get the current user, log out |
| `/decks` | List, create, get, and delete your own decks |
| `/cards` | Create, list, update, and delete cards in a deck |
| `/study` | Start a session, get the next card, submit an answer, practice, and view progress |
| `/search` | Search your cards, decks, and tags with `?q=` |
| `/tags` | Create tags and assign or remove them from cards |
| `/health` | `GET /health` and `GET /health/db` health checks |

Most routes require a JWT bearer token from `/auth/login`. Deck, card, study, search, and tag routes are scoped to the signed-in user — a deck or card that belongs to someone else returns `404 Not Found` rather than the resource.

A study answer is submitted as a quality score from 0 to 5:

```text
POST /study/submit-answer?card_id=<id>&quality=<0-5>
```

## 🔒 Security

- Every route except registration, login, and the health checks requires a login. A test fails if a new route forgets it.
- Decks, cards, tags, and study history belong to one user. Requests for someone else's return `404`.
- Passwords are 8 characters to 72 bytes long and hashed with bcrypt.
- An email is locked for up to 15 minutes after 10 failed logins. Counts are kept in memory, so running several backend processes would need a shared store.
- Logging out cancels all of that user's tokens, on every device.
- Inputs have length limits, and requests over 1 MB are refused.

## ✅ Running the tests

Backend tests cover scheduling, authentication, data ownership, input limits, and secrets committed by mistake:

```bash
cd backend
pytest
```

They use in-memory SQLite by default. To also test migrations and match production, point them at an **empty** PostgreSQL database. Its tables are deleted on every run:

```bash
TEST_DATABASE_URL=postgresql://postgres:password@localhost:5432/atlas_test pytest
```

In PowerShell, run `$env:TEST_DATABASE_URL = "postgresql://..."` first, then `pytest`.

Frontend tests run with Vitest:

```bash
cd frontend
npm test
npm run test:watch
npm run lint
```

## 🗂️ Project structure

```text
atlas/
├── backend/                 # FastAPI application and Alembic migrations
│   ├── app/
│   │   ├── core/            # Settings, SM-2 scheduler, card selector, security
│   │   ├── db/              # Database session
│   │   ├── dependencies/    # Auth dependency (current user)
│   │   ├── models/          # SQLAlchemy models: user, deck, card, tag, review history
│   │   ├── routers/         # auth, decks, cards, study, search, tags
│   │   ├── schemas/         # Pydantic request and response schemas
│   │   └── main.py          # FastAPI app, CORS, router registration, health checks
│   ├── migrations/          # Alembic migrations
│   ├── tests/               # Pytest tests
│   ├── Dockerfile
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/                # React + TypeScript application
│   ├── src/
│   │   ├── api/             # Axios client and API calls
│   │   ├── components/      # Shared components
│   │   ├── context/         # React context
│   │   ├── pages/           # Dashboard, deck view, study and practice sessions, search, login, register
│   │   ├── router/          # Route definitions
│   │   └── test/            # Vitest setup
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml       # db (PostgreSQL 15), backend (8000), frontend (5173)
└── README.md
```

## ⚠️ Known limitations

- **Deleting a card can silently fail.** Card delete uses the browser's
  native `window.confirm` dialog, which some browsers and automated
  environments suppress — the click then does nothing, with no error.
  (Deck delete uses the same pattern.)
- **Grading is invisible.** After grading a card you don't see the
  next-review date or the new interval.
- **No landing page.** The root URL goes straight to login when logged
  out; there is no public page explaining the app.
- **Registration gives no confirmation and doesn't log you in.** After
  signing up you have to log in separately, with no success message.
- **No success feedback on create/edit.** Creating or editing a deck or
  card gives no confirmation that it worked.
- **The study page shows no deck name or what each grade schedules.**
  The scale bar shows what is left, but you still grade without seeing
  when a card will come back.
- **The deck list shows answers beside questions.** Card answers are
  visible in the list view, which spoils self-testing at a glance.
- **First load is slow on the free tier.** Render spins the service
  down when idle, so a cold start can take ~45 seconds (already noted
  above).

## 🗺️ Planned features

- [ ] Replace `window.confirm` / `window.prompt` with in-page
  confirmation dialogs (card delete, deck delete, tag prompt)
- [ ] Show next-review date and interval after each grade
- [ ] Public landing page at the root URL
- [ ] Registration confirmation + automatic login after signup
- [ ] Success feedback when creating or editing decks and cards
- [ ] Study page header with deck name and what
  each grade schedules
- [ ] Hide answers in the deck list view
- [ ] Wire up the existing import/export routers (they exist in
  `backend/app/routers/` but aren't mounted in `main.py` yet)
- [ ] Run migrations automatically on deploy so the live database
  can't drift behind the code again

## 🚫 Deliberately out of scope (for now)

- AI-generated decks — considered and set aside; the cost isn't worth
  it for how little it would be used.
- Shared / collaborative decks — Atlas is single-user by design.
- Offline mode.

## ☁️ Deployment

Atlas is deployed on Render, with the frontend and backend as separate services. The production frontend is configured with `VITE_API_URL` pointing at the production backend, and the backend's CORS origins include the production frontend URL and the local development URLs.

The frontend static site needs this rule under **Redirects/Rewrites** in the Render dashboard:

| Source | Destination | Action |
| --- | --- | --- |
| `/*` | `/index.html` | Rewrite |

Pages like `/deck/4` exist only inside the React app, so without the rule refreshing any page except `/` shows "Not Found". The `Refresh check` workflow loads each kind of page on the live site and fails if the rule is missing. Add the rule again if the static site is ever recreated.

Database migrations do not run automatically on Render. Before deploying a version that adds one, run `alembic upgrade head` from `backend/` with `DATABASE_URL` set to the production database. Unset it afterwards, because it overrides your local `.env` file.

A GitHub Actions keepalive workflow (`.github/workflows/keepalive.yml`) pings the backend's `/health/db` endpoint on Mondays and Thursdays to reduce cold starts.
