# =============================================================================
# app.py — Flask Application Entry Point
# Defines all routes. DB models live in models.py, email in mailer.py.
# =============================================================================

import os
import json
from datetime import datetime, timedelta
from functools import wraps
from dotenv import load_dotenv

load_dotenv()

from flask import (
    Flask, render_template, request,
    redirect, url_for, session, jsonify
)
from werkzeug.security import generate_password_hash, check_password_hash
from apscheduler.schedulers.background import BackgroundScheduler

from models import db, User, Notification
from mailer import send_notification


# =============================================================================
# App Configuration
# =============================================================================

app = Flask(__name__)

app.secret_key = os.getenv("SECRET_KEY", "smart_notify_secret_2024_change_in_production")

# SQLite database stored alongside app.py
app.config["SQLALCHEMY_DATABASE_URI"]        = "sqlite:///smart_notify.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Bind SQLAlchemy to this app
db.init_app(app)


# =============================================================================
# Auth Decorator
# =============================================================================

def login_required(f):
    """Redirect to login if the user session is missing."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        return f(*args, **kwargs)
    return decorated


# =============================================================================
# Background Scheduler — processes scheduled notifications every minute
# =============================================================================

def process_scheduled():
    """
    Runs every 60 s in a background thread.
    Finds all 'scheduled' notifications whose scheduled_at has passed
    and attempts to send them via SendGrid.
    """
    with app.app_context():
        due = Notification.query.filter(
            Notification.status == "scheduled",
            Notification.scheduled_at <= datetime.utcnow()
        ).all()

        for notif in due:
            recipients = json.loads(notif.recipients)
            success, error = send_notification(recipients, notif.subject, notif.message)
            notif.status       = "sent" if success else "failed"
            notif.sent_at      = datetime.utcnow()
            notif.error_message = error
            db.session.commit()


scheduler = BackgroundScheduler()
scheduler.add_job(process_scheduled, "interval", minutes=1)
scheduler.start()


# =============================================================================
# Routes — Public (no login needed)
# =============================================================================

@app.route("/")
def index():
    """Root: redirect to dashboard if logged in, else to login."""
    return redirect(url_for("dashboard") if "user_id" in session else url_for("login"))


@app.route("/login", methods=["GET", "POST"])
def login():
    """
    GET  → render login page
    POST → validate credentials, create session
    """
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        user = User.query.filter_by(username=username).first()

        if user and check_password_hash(user.password, password):
            session["user_id"]  = user.id
            session["username"] = user.username
            return jsonify({"success": True})

        return jsonify({"success": False, "message": "Invalid username or password"})

    return render_template("auth.html", mode="login")


@app.route("/register", methods=["GET", "POST"])
def register():
    """
    GET  → render register page
    POST → validate fields, create new user
    """
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        email    = request.form.get("email",    "").strip()
        password = request.form.get("password", "")
        confirm  = request.form.get("confirm",  "")

        # ── Validation ──────────────────────────────
        if not all([username, email, password, confirm]):
            return jsonify({"success": False, "message": "All fields are required"})

        if password != confirm:
            return jsonify({"success": False, "message": "Passwords do not match"})

        if User.query.filter_by(username=username).first():
            return jsonify({"success": False, "message": "Username already taken"})

        if User.query.filter_by(email=email).first():
            return jsonify({"success": False, "message": "Email already registered"})

        # ── Create user ─────────────────────────────
        new_user = User(
            username = username,
            email    = email,
            password = generate_password_hash(password)
        )
        db.session.add(new_user)
        db.session.commit()

        return jsonify({"success": True, "message": "Account created! Please log in."})

    return render_template("auth.html", mode="register")


@app.route("/logout")
def logout():
    """Clear session and redirect to login."""
    session.clear()
    return redirect(url_for("login"))


# =============================================================================
# Routes — Protected (login required)
# =============================================================================

@app.route("/dashboard")
@login_required
def dashboard():
    """Main dashboard: aggregate stats + recent 5 notifications."""
    uid = session["user_id"]

    stats = {
        "total"     : Notification.query.filter_by(user_id=uid).count(),
        "sent"      : Notification.query.filter_by(user_id=uid, status="sent").count(),
        "failed"    : Notification.query.filter_by(user_id=uid, status="failed").count(),
        "scheduled" : Notification.query.filter_by(user_id=uid, status="scheduled").count(),
    }

    recent = (
        Notification.query
        .filter_by(user_id=uid)
        .order_by(Notification.created_at.desc())
        .limit(5)
        .all()
    )

    user = User.query.get(uid)
    return render_template("dashboard.html", user=user, stats=stats, recent=recent)


@app.route("/send", methods=["GET", "POST"])
@login_required
def send():
    """
    GET  → render compose form
    POST → validate, send or schedule notification
    """
    if request.method == "POST":
        data = request.get_json()

        subject      = data.get("subject", "").strip()
        message      = data.get("message", "").strip()
        raw_recips   = data.get("recipients", "")
        notif_type   = data.get("type", "immediate")   # immediate | scheduled
        scheduled_at = data.get("scheduled_at", "")

        # ── Basic validation ─────────────────────────
        if not all([subject, message, raw_recips]):
            return jsonify({"success": False, "message": "All fields are required"})

        # ── Parse recipients ─────────────────────────
        recipients = [
            r.strip()
            for r in raw_recips.replace("\n", ",").split(",")
            if r.strip()
        ]
        if not recipients:
            return jsonify({"success": False, "message": "No valid recipients found"})

        # ── Build DB record ──────────────────────────
        notif = Notification(
            user_id         = session["user_id"],
            subject         = subject,
            message         = message,
            recipients      = json.dumps(recipients),
            recipient_count = len(recipients),
            notification_type = notif_type,
        )

        # ── Scheduled path ───────────────────────────
        if notif_type == "scheduled":
            if not scheduled_at:
                return jsonify({"success": False, "message": "Please choose a schedule time"})
            try:
                notif.scheduled_at = datetime.fromisoformat(scheduled_at)
                notif.status       = "scheduled"
                db.session.add(notif)
                db.session.commit()
                friendly = notif.scheduled_at.strftime("%b %d, %Y at %H:%M")
                return jsonify({"success": True, "message": f"Scheduled for {friendly}"})
            except ValueError:
                return jsonify({"success": False, "message": "Invalid date/time format"})

        # ── Immediate path ───────────────────────────
        success, error = send_notification(recipients, subject, message)
        notif.status        = "sent" if success else "failed"
        notif.sent_at       = datetime.utcnow()
        notif.error_message = error
        db.session.add(notif)
        db.session.commit()

        if success:
            n = len(recipients)
            return jsonify({"success": True, "message": f"Sent to {n} recipient{'s' if n>1 else ''}!"})
        return jsonify({"success": False, "message": f"Send failed: {error}"})

    return render_template("send.html")


@app.route("/history")
@login_required
def history():
    """Paginated notification log with optional status filter."""
    uid    = session["user_id"]
    status = request.args.get("status", "all")
    page   = request.args.get("page", 1, type=int)

    query = Notification.query.filter_by(user_id=uid)
    if status != "all":
        query = query.filter_by(status=status)

    pagination = query.order_by(Notification.created_at.desc()).paginate(page=page, per_page=10)
    return render_template("history.html", pagination=pagination, status=status)


# =============================================================================
# API Endpoints (JSON)
# =============================================================================

@app.route("/api/chart-data")
@login_required
def api_chart_data():
    """
    Returns daily notification counts for the last 7 days.
    Used by dashboard.js to draw the Chart.js line graph.
    """
    uid    = session["user_id"]
    labels = []
    counts = []

    for i in range(6, -1, -1):
        day   = datetime.utcnow() - timedelta(days=i)
        start = day.replace(hour=0,  minute=0,  second=0,  microsecond=0)
        end   = day.replace(hour=23, minute=59, second=59, microsecond=999999)

        count = Notification.query.filter(
            Notification.user_id    == uid,
            Notification.created_at >= start,
            Notification.created_at <= end
        ).count()

        labels.append(day.strftime("%a"))
        counts.append(count)

    return jsonify({"labels": labels, "counts": counts})


@app.route("/api/notification/<int:notif_id>", methods=["DELETE"])
@login_required
def api_delete(notif_id):
    """Delete a single notification record belonging to the current user."""
    notif = Notification.query.filter_by(
        id=notif_id, user_id=session["user_id"]
    ).first()

    if not notif:
        return jsonify({"success": False, "message": "Not found"}), 404

    db.session.delete(notif)
    db.session.commit()
    return jsonify({"success": True})


# =============================================================================
# Entry Point
# =============================================================================

if __name__ == "__main__":
    with app.app_context():
        db.create_all()   # creates tables if they don't exist
    app.run(debug=True, port=5000)
