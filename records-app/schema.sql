-- Student Records System schema
-- Old `records` table is dropped so the redesign starts clean.
DROP TABLE IF EXISTS records CASCADE;

CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(32) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    course VARCHAR(120),
    year_level VARCHAR(16),
    gpa NUMERIC(3, 2) DEFAULT 0.00,
    address TEXT,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_student_id ON students (student_id);
CREATE INDEX IF NOT EXISTS idx_students_year ON students (year_level);
CREATE INDEX IF NOT EXISTS idx_students_course ON students (course);
