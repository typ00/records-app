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


@app.route("/api/records", methods=["GET"])
def list_records():
    records = db.fetch_all_records()
    return jsonify(records)


@app.route("/api/records/<int:record_id>", methods=["GET"])
def get_record(record_id):
    record = db.fetch_record(record_id)
    if record is None:
        return jsonify({"error": "Record not found"}), 404
    return jsonify(record)


@app.route("/api/records", methods=["POST"])
def add_record():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not name:
        return jsonify({"error": "Name is required"}), 400

    record = db.create_record(name, email, notes)
    return jsonify(record), 201


@app.route("/api/records/<int:record_id>", methods=["PUT"])
def edit_record(record_id):
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not name:
        return jsonify({"error": "Name is required"}), 400

    existing = db.fetch_record(record_id)
    if existing is None:
        return jsonify({"error": "Record not found"}), 404

    updated = db.update_record(record_id, name, email, notes)
    return jsonify(updated)


@app.route("/api/records/<int:record_id>", methods=["DELETE"])
def remove_record(record_id):
    existing = db.fetch_record(record_id)
    if existing is None:
        return jsonify({"error": "Record not found"}), 404

    db.delete_record(record_id)
    return jsonify({"success": True})


if __name__ == "__main__":
    db.init_db()
    app.run(debug=True, host="0.0.0.0", port=5000)
