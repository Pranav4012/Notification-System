# =============================================================================
# models.py — Database Models
# All SQLAlchemy ORM models live here. Imported by app.py.
# =============================================================================

from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

# db instance — initialised in app.py via db.init_app(app)
db = SQLAlchemy()


class User(db.Model):
    """
    Represents an operator account.
    Passwords are stored as bcrypt hashes (never plain text).
    """
    __tablename__ = "users"

    id         = db.Column(db.Integer,     primary_key=True)
    username   = db.Column(db.String(80),  unique=True, nullable=False)
    email      = db.Column(db.String(120), unique=True, nullable=False)
    password   = db.Column(db.String(200), nullable=False)               # hashed
    created_at = db.Column(db.DateTime,    default=datetime.utcnow)

    # One user → many notifications
    notifications = db.relationship("Notification", backref="user", lazy=True)

    def __repr__(self):
        return f"<User {self.username}>"


class Notification(db.Model):
    """
    Stores every notification (sent, scheduled, or failed).
    recipients — JSON-encoded list of email strings.
    """
    __tablename__ = "notifications"

    id               = db.Column(db.Integer,     primary_key=True)
    user_id          = db.Column(db.Integer,     db.ForeignKey("users.id"), nullable=False)

    # Content
    subject          = db.Column(db.String(200), nullable=False)
    message          = db.Column(db.Text,        nullable=False)
    recipients       = db.Column(db.Text,        nullable=False)   # JSON list of emails
    recipient_count  = db.Column(db.Integer,     default=1)

    # Status tracking
    status           = db.Column(db.String(20),  default="pending")
    #   pending   → created but not yet processed
    #   sent      → successfully delivered
    #   failed    → SendGrid returned an error
    #   scheduled → waiting for scheduled_at time

    # Timing
    notification_type = db.Column(db.String(20), default="immediate")  # immediate | scheduled
    scheduled_at      = db.Column(db.DateTime,   nullable=True)
    sent_at           = db.Column(db.DateTime,   nullable=True)
    created_at        = db.Column(db.DateTime,   default=datetime.utcnow)

    # Error info if failed
    error_message    = db.Column(db.Text, nullable=True)

    def __repr__(self):
        return f"<Notification id={self.id} status={self.status}>"
