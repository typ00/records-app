# Records Manager

A simple full-stack app for storing and managing records.

- **Backend:** Python (Flask) with a REST API
- **Database:** PostgreSQL (via `psycopg2`)
- **Frontend:** Plain HTML/CSS/JavaScript (no frameworks, no build step)

## What it does

A single page where you can add, view, edit, and delete "records" (name, email,
notes). Every action calls the Flask API, which reads and writes rows in a
PostgreSQL table.

## Requirements

- Python 3.9 or newer
- PostgreSQL installed and running (locally, or a connection string to a remote instance)
- `pip` (comes with Python)

## Setup instructions

### 1. Unzip the project

Unzip `records-app.zip` and open a terminal inside the resulting `records-app/` folder.

### 2. Create a PostgreSQL database

If you don't already have one, create a database for this app. In a terminal
with `psql` available:

```bash
createdb records_db
```

(Or open `psql` and run `CREATE DATABASE records_db;`)

### 3. Create a virtual environment and install dependencies

```bash
python3 -m venv venv
source venv/bin/activate      # on Windows: venv\Scripts\activate

pip install -r requirements.txt
```

### 4. Configure your database connection

Copy the example env file and fill in your actual PostgreSQL credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```
FLASK_SECRET_KEY=any-random-string

DB_HOST=localhost
DB_PORT=5432
DB_NAME=records_db
DB_USER=postgres
DB_PASSWORD=your_password_here
```

### 5. Run the app

```bash
python app.py
```

On first run, the app automatically creates the `records` table in your
database (from `schema.sql`) if it doesn't exist yet.

You should see output like:

```
* Running on http://0.0.0.0:5000
```

### 6. Open it in your browser

Go to:

```
http://localhost:5000
```

You can now add, edit, and delete records — everything is saved in your
PostgreSQL database.

## Project structure

```
records-app/
├── app.py              # Flask app and API routes
├── db.py                # Database connection + queries
├── schema.sql            # SQL to create the records table
├── requirements.txt       # Python dependencies
├── .env.example           # Template for your DB credentials
├── templates/
│   └── index.html         # Main page
└── static/
    ├── style.css           # Styling
    └── script.js            # Frontend logic (fetch calls to the API)
```

## API reference

| Method | Path                  | Description          |
|--------|-----------------------|-----------------------|
| GET    | `/api/records`        | List all records      |
| GET    | `/api/records/<id>`   | Get a single record    |
| POST   | `/api/records`        | Create a new record     |
| PUT    | `/api/records/<id>`   | Update a record          |
| DELETE | `/api/records/<id>`   | Delete a record           |

## Troubleshooting

- **`psycopg2.OperationalError: could not connect to server`** — PostgreSQL
  isn't running, or your `DB_HOST`/`DB_PORT` in `.env` are wrong.
- **`FATAL: password authentication failed`** — double-check `DB_USER` and
  `DB_PASSWORD` in `.env` match a real PostgreSQL role.
- **`database "records_db" does not exist`** — run `createdb records_db` (or
  create it via `psql`) before starting the app.
- **Port 5000 already in use** — change the port in the last line of
  `app.py` (`app.run(..., port=5000)`) to something else, e.g. `5001`.
