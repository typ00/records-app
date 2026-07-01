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
    """Create the students table if it doesn't already exist."""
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


def _serialize(row):
    """Convert a DB row (RealDictRow) into a JSON-safe dict."""
    if row is None:
        return None
    out = dict(row)
    if "gpa" in out and out["gpa"] is not None:
        out["gpa"] = float(out["gpa"])
    if "created_at" in out and out["created_at"] is not None:
        out["created_at"] = out["created_at"].isoformat()
    return out


def fetch_all_students():
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute("SELECT * FROM students ORDER BY created_at DESC;")
            return [_serialize(r) for r in cur.fetchall()]
    finally:
        conn.close()


def fetch_student(student_id):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute("SELECT * FROM students WHERE id = %s;", (student_id,))
            return _serialize(cur.fetchone())
    finally:
        conn.close()


def create_student(data):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                """
                INSERT INTO students (
                    student_id, first_name, last_name, email, phone,
                    course, year_level, gpa, address, notes
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING *;
                """,
                (
                    data["student_id"],
                    data["first_name"],
                    data["last_name"],
                    data.get("email") or None,
                    data.get("phone") or None,
                    data.get("course") or None,
                    data.get("year_level") or None,
                    data.get("gpa") if data.get("gpa") is not None else 0,
                    data.get("address") or None,
                    data.get("notes") or None,
                ),
            )
            new_row = _serialize(cur.fetchone())
        conn.commit()
        return new_row
    finally:
        conn.close()


def update_student(student_id, data):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                """
                UPDATE students SET
                    student_id = %s,
                    first_name = %s,
                    last_name = %s,
                    email = %s,
                    phone = %s,
                    course = %s,
                    year_level = %s,
                    gpa = %s,
                    address = %s,
                    notes = %s
                WHERE id = %s
                RETURNING *;
                """,
                (
                    data["student_id"],
                    data["first_name"],
                    data["last_name"],
                    data.get("email") or None,
                    data.get("phone") or None,
                    data.get("course") or None,
                    data.get("year_level") or None,
                    data.get("gpa") if data.get("gpa") is not None else 0,
                    data.get("address") or None,
                    data.get("notes") or None,
                    student_id,
                ),
            )
            updated = _serialize(cur.fetchone())
        conn.commit()
        return updated
    finally:
        conn.close()


def delete_student(student_id):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM students WHERE id = %s;", (student_id,))
            deleted = cur.rowcount
        conn.commit()
        return deleted > 0
    finally:
        conn.close()
