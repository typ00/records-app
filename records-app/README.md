# Aurora — Student Records System

A full-stack student records app with a fluid, animated, glassmorphic frontend
and a Python/Flask + PostgreSQL backend.

- **Backend:** Python (Flask) with a REST API
- **Database:** PostgreSQL (via `psycopg2`)
- **Frontend:** Plain HTML / CSS / JavaScript — no frameworks, no build step

## What it does

Manage students: add, view, edit, and delete students with full details
(student ID, name, email, phone, course, year, GPA, address, notes). Search,
filter by year, switch between grid/list views, and enjoy a parallax animated
UI with glassmorphism, card tilt effects, and smooth transitions.

## Requirements

- Python 3.9 or newer
- PostgreSQL installed and running (locally, or a connection string to a remote instance)
- `pip` (comes with Python)

## Setup instructions

### 1. Create a PostgreSQL database

If you don't already have one, create a database for this app. In a terminal
with `psql` available:

```bash
createdb records_db
```

### 2. Create a virtual environment and install dependencies

```bash
cd records-app
python3 -m venv venv
source venv/bin/activate      # on Windows: venv\Scripts\activate

pip install -r requirements.txt
```

### 3. Configure your database connection

Edit `.env`:

```
FLASK_SECRET_KEY=any-random-string

DB_HOST=localhost
DB_PORT=5432
DB_NAME=records_db
DB_USER=postgres
DB_PASSWORD=your_password_here
```

### 4. Run the app

```bash
python app.py
```

On first run, the app automatically creates the `students` table in your
database (from `schema.sql`) if it doesn't exist yet.

You should see output like:

```
* Running on http://0.0.0.0:5000
```

### 5. Open it in your browser

Go to:

```
http://localhost:5000
```

## Project structure

```
records-app/
├── app.py              # Flask app and API routes
├── db.py                # Database connection + queries
├── schema.sql            # SQL to create the students table
├── requirements.txt       # Python dependencies
├── .env                   # Database credentials
├── templates/
│   └── index.html         # Main page
└── static/
    ├── style.css           # Styling
    └── script.js            # Frontend logic (fetch calls to the API)
```

## API reference

| Method | Path                        | Description          |
|--------|-----------------------------|----------------------|
| GET    | `/api/students`             | List all students    |
| GET    | `/api/students/<id>`        | Get a single student |
| POST   | `/api/students`             | Create a new student |
| PUT    | `/api/students/<id>`        | Update a student     |
| DELETE | `/api/students/<id>`        | Delete a student     |

## Troubleshooting

- **`psycopg2.OperationalError: could not connect to server`** — PostgreSQL
  isn't running, or your `DB_HOST`/`DB_PORT` in `.env` are wrong.
- **`FATAL: password authentication failed`** — double-check `DB_USER` and
  `DB_PASSWORD` in `.env` match a real PostgreSQL role.
- **`database "records_db" does not exist`** — run `createdb records_db` (or
  create it via `psql`) before starting the app.
- **Port 5000 already in use** — change the port in the last line of
  `app.py` (`app.run(..., port=5000)`) to something else, e.g. `5001`.
