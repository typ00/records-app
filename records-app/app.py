import os
from flask import Flask, jsonify, request, render_template
from dotenv import load_dotenv

import db

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "dev-secret-key")


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/students", methods=["GET"])
def list_students():
    students = db.fetch_all_students()
    return jsonify(students)


@app.route("/api/students/<int:student_id>", methods=["GET"])
def get_student(student_id):
    student = db.fetch_student(student_id)
    if student is None:
        return jsonify({"error": "Student not found"}), 404
    return jsonify(student)


@app.route("/api/students", methods=["POST"])
def add_student():
    data = request.get_json(silent=True) or {}
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    student_id = (data.get("student_id") or "").strip()

    if not first_name or not last_name:
        return jsonify({"error": "First and last name are required"}), 400
    if not student_id:
        return jsonify({"error": "Student ID is required"}), 400

    try:
        gpa = float(data.get("gpa") or 0)
    except (TypeError, ValueError):
        return jsonify({"error": "GPA must be a number"}), 400

    student = db.create_student(
        {
            "student_id": student_id,
            "first_name": first_name,
            "last_name": last_name,
            "email": data.get("email", ""),
            "phone": data.get("phone", ""),
            "course": data.get("course", ""),
            "year_level": data.get("year_level", ""),
            "gpa": gpa,
            "address": data.get("address", ""),
            "notes": data.get("notes", ""),
        }
    )
    return jsonify(student), 201


@app.route("/api/students/<int:student_id>", methods=["PUT"])
def edit_student(student_id):
    data = request.get_json(silent=True) or {}
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    sid = (data.get("student_id") or "").strip()

    if not first_name or not last_name:
        return jsonify({"error": "First and last name are required"}), 400
    if not sid:
        return jsonify({"error": "Student ID is required"}), 400

    try:
        gpa = float(data.get("gpa") or 0)
    except (TypeError, ValueError):
        return jsonify({"error": "GPA must be a number"}), 400

    existing = db.fetch_student(student_id)
    if existing is None:
        return jsonify({"error": "Student not found"}), 404

    updated = db.update_student(
        student_id,
        {
            "student_id": sid,
            "first_name": first_name,
            "last_name": last_name,
            "email": data.get("email", ""),
            "phone": data.get("phone", ""),
            "course": data.get("course", ""),
            "year_level": data.get("year_level", ""),
            "gpa": gpa,
            "address": data.get("address", ""),
            "notes": data.get("notes", ""),
        },
    )
    return jsonify(updated)


@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def remove_student(student_id):
    existing = db.fetch_student(student_id)
    if existing is None:
        return jsonify({"error": "Student not found"}), 404

    db.delete_student(student_id)
    return jsonify({"success": True})


if __name__ == "__main__":
    db.init_db()
    app.run(debug=True, host="0.0.0.0", port=5000)
