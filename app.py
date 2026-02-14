from flask import Flask, render_template, request, jsonify
import json
from datetime import datetime, timedelta
from pathlib import Path

app = Flask(__name__)
DB_PATH = Path("data.json")

def load_db():
    if not DB_PATH.exists():
        return {"apps": []}
    return json.loads(DB_PATH.read_text())

def save_db(db):
    DB_PATH.write_text(json.dumps(db, indent=2))

@app.get("/")
def home():
    return render_template("index6.html")

@app.get("/api/apps")
def get_apps():
    db = load_db()
    return jsonify(db["apps"])

@app.post("/api/apps")
def add_app():
    db = load_db()
    body = request.json or {}

    company = (body.get("company") or "").strip()
    role = (body.get("role") or "").strip()
    link = (body.get("link") or "").strip()
    status = (body.get("status") or "Applied").strip()

    if not company or not role:
        return jsonify({"error": "Company and role are required."}), 400

    created = datetime.utcnow()
    follow_up = created + timedelta(days=8)

    item = {
        "id": int(created.timestamp() * 1000),
        "company": company,
        "role": role,
        "link": link,
        "status": status,
        "created_utc": created.isoformat() + "Z",
        "follow_up_utc": follow_up.isoformat() + "Z"
    }

    db["apps"].insert(0, item)
    save_db(db)
    return jsonify(item), 201

@app.patch("/api/apps/<int:item_id>")
def update_app(item_id):
    db = load_db()
    body = request.json or {}

    for a in db["apps"]:
        if a["id"] == item_id:
            for k in ["company", "role", "link", "status"]:
                if k in body and isinstance(body[k], str):
                    a[k] = body[k].strip()
            save_db(db)
            return jsonify({"ok": True})

    return jsonify({"error": "Not found."}), 404

@app.delete("/api/apps/<int:item_id>")
def delete_app(item_id):
    db = load_db()
    before = len(db["apps"])
    db["apps"] = [a for a in db["apps"] if a["id"] != item_id]
    if len(db["apps"]) == before:
        return jsonify({"error": "Not found."}), 404
    save_db(db)
    return jsonify({"ok": True})

# PWA assets
@app.get("/manifest.json")
def manifest():
    return app.send_static_file("manifest.json")

@app.get("/sw.js")
def sw():
    return app.send_static_file("sw.js")

if __name__ == "__main__":
    app.run(debug=True)
