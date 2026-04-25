# ⚡ Smart Notification System

A full-stack web application for intelligent email notification management.
Built with Flask · SQLite · SendGrid · Dark Anime UI.

---

## 📁 Project Structure

```
smart_notify/
│
├── app.py                  ← Flask app: all routes + scheduler
├── models.py               ← SQLAlchemy DB models (User, Notification)
├── mailer.py               ← SendGrid email sending logic
├── requirements.txt        ← Python dependencies
├── README.md               ← This file
│
├── templates/
│   ├── base.html           ← Shared layout (sidebar, topbar, background)
│   ├── auth.html           ← Login + Register (both in one file, mode-switched)
│   ├── dashboard.html      ← Stats, 7-day chart, quick actions, recent log
│   ├── send.html           ← Compose & send / schedule notifications
│   └── history.html        ← Paginated notification history with filters
│
└── static/
    ├── css/
    │   ├── base.css        ← Variables, reset, sidebar, topbar, shared components
    │   ├── auth.css        ← Login / Register page styles
    │   ├── dashboard.css   ← Stat cards, chart, quick actions, recent table
    │   ├── send.css        ← Compose form, live preview, tips panel
    │   └── history.css     ← Filter bar, notification list, pagination
    │
    └── js/
        ├── main.js         ← Global: particles, sidebar toggle, card animations
        ├── auth.js         ← Login/register form submit, tab switching, validation
        ├── dashboard.js    ← Stat counter animation + Chart.js rendering
        ├── send.js         ← Preview update, email tags, form submit
        └── history.js      ← Delete notification with slide-out animation
```

---

##  Setup & Installation

### Step 1 — Clone / Extract
```bash
cd smart_notify
```

### Step 2 — Create a virtual environment
```bash
# Create
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Mac / Linux)
source venv/bin/activate
```

### Step 3 — Install dependencies
```bash
pip install -r requirements.txt
```

### Step 4 — Configure SendGrid
Open `mailer.py` and update the two constants at the top:
```python
SENDGRID_API_KEY = "YOUR_SENDGRID_API_KEY"
SENDER_EMAIL     = "your_verified_sender@example.com"
```
>  The sender email **must be verified** in your SendGrid account.
> Go to: **sendgrid.com → Settings → Sender Authentication**

### Step 5 — Run
```bash
python app.py
```

### Step 6 — Open in browser
```
http://localhost:5000
```

The SQLite database (`smart_notify.db`) is created automatically on first run.

---

## 🌟 Features

| Feature | Details |
|---|---|
| 🔐 Auth | Register, login, logout with hashed passwords (Werkzeug) |
| 📧 Immediate Send | Send email to one or many recipients right away |
| ⏰ Scheduled Send | Schedule emails for any future date/time (checked every 60 s) |
| 📨 Bulk Mode | Paste multiple emails — shown as tag chips |
| 👁 Live Preview | See how your email looks while you type |
| 📊 Dashboard | 4 stat cards + animated 7-day activity chart |
| 📋 History Log | Filterable, paginated list of all notifications |
| 🗑 Delete Records | Remove individual entries with slide-out animation |
| 🎨 Dark Anime UI | Animated SVG characters, nebula background, Orbitron font |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, Flask 3.0 |
| Database | SQLite via Flask-SQLAlchemy |
| Email | SendGrid API v6 |
| Scheduler | APScheduler (background thread, 60 s interval) |
| Frontend | HTML5, CSS3, Vanilla JS |
| Fonts | Orbitron, Rajdhani, Share Tech Mono (Google Fonts) |
| Charts | Chart.js (CDN) |

---

## 📧 SendGrid Setup Guide

1. Sign up free at [sendgrid.com](https://sendgrid.com)
2. Go to **Settings → API Keys → Create API Key**
3. Choose **"Restricted Access"** → enable **Mail Send**
4. Copy the key and paste it into `mailer.py`
5. Go to **Settings → Sender Authentication → Single Sender Verification**
6. Add and verify the email address you put in `SENDER_EMAIL`

---

## 🔒 Security Notes

- Passwords are stored as **bcrypt hashes** — never plain text
- All protected routes use the `@login_required` decorator
- Sessions are server-side Flask sessions with a secret key
- **Change `app.secret_key`** in `app.py` before deploying to production
- **Never commit your SendGrid API key** to a public repository — use environment variables in production

---

## 🎨 UI Design Notes

- **Background** — animated nebula blobs + twinkling star field + perspective grid
- **Sidebar mascot** — inline SVG anime character (no external image request)
- **Auth page** — large floating anime character with speech bubble
- **Fonts** — Orbitron (headings/labels), Rajdhani (body), Share Tech Mono (code/stats)
- **Colour palette** — deep space dark (#04040f) + purple brand (#7c3aed) + cyan accent
- **Animations** — card entrance stagger, stat counter, particle rise, character float

---

## 🗂 CSS Architecture

Each CSS file has one clear responsibility:

| File | Covers |
|---|---|
| `base.css` | CSS variables, reset, background, sidebar, topbar, shared components (card, badge, field, button) |
| `auth.css` | Auth page two-column layout, speech bubble, anime SVG, form card, tabs |
| `dashboard.css` | Stat card grid, chart canvas, quick actions, recent notifications table |
| `send.css` | Compose layout, toggle group, character counter, email tags, live preview, tips |
| `history.css` | Filter bar, history list items, delete button, pagination |

---

*Built with ⚡ Flask + SendGrid + Anime Power!*
