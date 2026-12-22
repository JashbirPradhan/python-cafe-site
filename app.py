import os
import re
import secrets
import sqlite3
from datetime import timedelta
from pathlib import Path

from flask import Flask, abort, current_app, g, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash


BASE_DIR = Path(__file__).resolve().parent
PUBLIC_ASSETS = {
    "style.css",
    "script.js",
    "auth.js",
    "install.js",
    "manifest.json",
    "service-worker.js",
    "icon.svg",
    "offline.html",
}
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["DATABASE"])
        g.db.row_factory = sqlite3.Row
    return g.db


def close_db(_error=None):
    database = g.pop("db", None)
    if database is not None:
        database.close()


def initialize_database(database_path):
    path = Path(database_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    database = sqlite3.connect(path)
    try:
        database.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        database.commit()
    finally:
        database.close()


def create_app(test_config=None):
    app = Flask(__name__, static_folder=None)
    instance_dir = BASE_DIR / "instance"
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("FLASK_SECRET_KEY") or secrets.token_urlsafe(32),
        DATABASE=os.environ.get("DATABASE_PATH", str(instance_dir / "cafe.db")),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.environ.get("SESSION_COOKIE_SECURE", "false").lower() == "true",
        PERMANENT_SESSION_LIFETIME=timedelta(days=30),
        MAX_CONTENT_LENGTH=16 * 1024,
    )
    if test_config:
        app.config.update(test_config)

    initialize_database(app.config["DATABASE"])
    app.teardown_appcontext(close_db)

    @app.get("/")
    @app.get("/index.html")
    def home():
        return send_from_directory(BASE_DIR, "index.html")

    @app.get("/menu")
    @app.get("/menu.html")
    def menu():
        return send_from_directory(BASE_DIR, "menu.html")

    @app.get("/login")
    @app.get("/login.html")
    def login_page():
        return send_from_directory(BASE_DIR, "login.html")

    @app.get("/register")
    @app.get("/register.html")
    def register_page():
        return send_from_directory(BASE_DIR, "register.html")

    @app.get("/<path:filename>")
    def public_asset(filename):
        if filename not in PUBLIC_ASSETS:
            abort(404)
        return send_from_directory(BASE_DIR, filename)

    @app.post("/api/register")
    def register():
        if not request.is_json:
            return jsonify(error="Send registration details as JSON."), 415

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="Invalid registration details."), 400

        name = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        password = data.get("password", "")
        confirmation = data.get("confirm_password", "")

        if not name or len(name) > 100 or not EMAIL_PATTERN.fullmatch(email):
            return jsonify(error="Enter a valid name and email address."), 400
        if not isinstance(password, str) or not 8 <= len(password) <= 128:
            return jsonify(error="Password must be between 8 and 128 characters."), 400
        if password != confirmation:
            return jsonify(error="Passwords do not match."), 400

        database = get_db()
        try:
            cursor = database.execute(
                "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
                (name, email, generate_password_hash(password)),
            )
            database.commit()
        except sqlite3.IntegrityError:
            return jsonify(error="An account with that email already exists."), 409

        session.clear()
        session["user_id"] = cursor.lastrowid
        session["user_name"] = name
        return jsonify(ok=True, name=name), 201

    @app.post("/api/login")
    def authenticate():
        if not request.is_json:
            return jsonify(error="Send sign-in details as JSON."), 415

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="Invalid sign-in details."), 400

        email = str(data.get("email", "")).strip().lower()
        password = data.get("password", "")
        if not email or not isinstance(password, str):
            return jsonify(error="Email or password is incorrect."), 401

        user = get_db().execute(
            "SELECT id, name, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()
        if user is None or not check_password_hash(user["password_hash"], password):
            return jsonify(error="Email or password is incorrect."), 401

        session.clear()
        session["user_id"] = user["id"]
        session["user_name"] = user["name"]
        session.permanent = bool(data.get("remember"))
        return jsonify(ok=True, name=user["name"])

    @app.get("/api/session")
    def session_status():
        authenticated = "user_id" in session
        return jsonify(
            authenticated=authenticated,
            name=session.get("user_name") if authenticated else None,
        )

    @app.post("/api/logout")
    def logout():
        if not request.is_json:
            return jsonify(error="Send a JSON request to sign out."), 415
        session.clear()
        return jsonify(ok=True)

    @app.get("/health")
    def health():
        return jsonify(status="ok")

    @app.after_request
    def prevent_api_caching(response):
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        elif request.path == "/service-worker.js":
            response.headers["Cache-Control"] = "no-cache"
        return response

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host=os.environ.get("HOST", "127.0.0.1"),
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG") == "1",
    )