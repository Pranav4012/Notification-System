/* =============================================================================
   main.js — Global JavaScript
   Loaded on every page (base.html + auth.html).
   Responsibilities:
     - Sidebar toggle
     - Floating background particles
     - Card entrance animations (staggered)
     - Topbar status text blinking cursor
   Page-specific logic lives in auth.js / dashboard.js / send.js / history.js
============================================================================= */


/* ─────────────────────────────────────────────────────────────
   SIDEBAR TOGGLE
   Works on both mobile (slide in/out) and desktop (collapse).
───────────────────────────────────────────────────────────── */
function toggleSidebar() {
  const sidebar = document.getElementById('js-sidebar');
  const main    = document.getElementById('js-main');
  if (!sidebar) return;

  if (window.innerWidth <= 768) {
    // Mobile: slide sidebar in/out using a CSS class
    sidebar.classList.toggle('sidebar--open');
  } else {
    // Desktop: push main content left/right
    const collapsed = sidebar.dataset.collapsed === 'true';
    if (collapsed) {
      sidebar.style.transform = '';
      main.style.marginLeft   = 'var(--sidebar-width)';
      sidebar.dataset.collapsed = 'false';
    } else {
      sidebar.style.transform = 'translateX(-100%)';
      main.style.marginLeft   = '0';
      sidebar.dataset.collapsed = 'true';
    }
  }
}


/* ─────────────────────────────────────────────────────────────
   FLOATING BACKGROUND PARTICLES
   Creates small glowing dots that drift upward.
───────────────────────────────────────────────────────────── */
function initParticles() {
  const container = document.getElementById('js-particles');
  if (!container) return;

  const PARTICLE_COUNT = 20;

  // Inject the keyframe animation once
  if (!document.getElementById('particle-keyframes')) {
    const style = document.createElement('style');
    style.id = 'particle-keyframes';
    style.textContent = `
      @keyframes particle-rise {
        0%   { transform: translateY(0)   scale(1); opacity: 0;   }
        10%  { opacity: 1; }
        90%  { opacity: .7; }
        100% { transform: translateY(-110vh) scale(.4); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const dot = document.createElement('div');

    const size     = (Math.random() * 3 + 1).toFixed(1);
    const left     = (Math.random() * 100).toFixed(1);
    const delay    = (Math.random() * -30).toFixed(1);     // negative = already mid-flight
    const duration = (Math.random() * 18 + 10).toFixed(1);
    const alpha    = (Math.random() * 0.5 + 0.2).toFixed(2);
    const glow     = (Math.random() * 6 + 2).toFixed(0);

    dot.style.cssText = `
      position  : absolute;
      width     : ${size}px;
      height    : ${size}px;
      border-radius: 50%;
      left      : ${left}%;
      bottom    : -10px;
      background: rgba(124,58,237,${alpha});
      box-shadow: 0 0 ${glow}px rgba(124,58,237,.5);
      animation : particle-rise ${duration}s linear ${delay}s infinite;
    `;
    container.appendChild(dot);
  }
}


/* ─────────────────────────────────────────────────────────────
   CARD ENTRANCE ANIMATIONS
   Each .card and .stat-card fades in and slides up on load.
───────────────────────────────────────────────────────────── */
function initCardAnimations() {
  const targets = document.querySelectorAll(
    '.card, .stat-card, .history-item, .auth-card'
  );

  targets.forEach((el, i) => {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(22px)';
    el.style.transition = `opacity .45s ease ${i * 0.07}s, transform .45s ease ${i * 0.07}s`;

    // Double rAF ensures the initial style is painted before transition starts
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.opacity   = '1';
      el.style.transform = 'translateY(0)';
    }));
  });
}


/* ─────────────────────────────────────────────────────────────
   STATUS TEXT BLINKING CURSOR
   Appends a blinking block cursor to the "SYSTEM ONLINE" text.
───────────────────────────────────────────────────────────── */
function initStatusCursor() {
  const el = document.getElementById('js-status-text');
  if (!el) return;

  const base = el.textContent;
  let show   = true;

  setInterval(() => {
    el.textContent = base + (show ? '█' : ' ');
    show = !show;
  }, 700);
}


/* ─────────────────────────────────────────────────────────────
   INITIALISE EVERYTHING on DOMContentLoaded
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initCardAnimations();
  initStatusCursor();
});
