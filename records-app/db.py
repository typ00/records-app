import os
import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "port": os.environ.get("DB_PORT", "5432"),
    "dbname": os.environ.get("DB_NAME", "records_db"),
    "user": os.environ.get("DB_USER", "postgres"),
    "password": os.environ.get("DB_PASSWORD", ""),
}


def get_connection():
    return psycopg2.connect(**DB_CONFIG)


def init_db():
    """Create the records table if it doesn't already exist."""
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    with open(schema_path, "r") as f:
        schema_sql = f.read()

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(schema_sql)
        conn.commit()
    finally:
        conn.close()


def fetch_all_records():
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute("SELECT * FROM records ORDER BY created_at DESC;")
            return cur.fetchall()
    finally:
        conn.close()


def fetch_record(record_id):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute("SELECT * FROM records WHERE id = %s;", (record_id,))
            return cur.fetchone()
    finally:
        conn.close()


def create_record(name, email, notes):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                """
                INSERT INTO records (name, email, notes)
                VALUES (%s, %s, %s)
                RETURNING *;
                """,
                (name, email, notes),
            )
            new_record = cur.fetchone()
        conn.commit()
        return new_record
    finally:
        conn.close()


def update_record(record_id, name, email, notes):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                """
                UPDATE records
                SET name = %s, email = %s, notes = %s
                WHERE id = %s
                RETURNING *;
                """,
                (name, email, notes, record_id),
            )
            updated = cur.fetchone()
        conn.commit()
        return updated
    finally:
        conn.close()


def delete_record(record_id):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM records WHERE id = %s;", (record_id,))
            deleted = cur.rowcount
        conn.commit()
        return deleted > 0
    finally:
        conn.close()
