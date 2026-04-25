/* =============================================================================
   dashboard.js — Dashboard Page Logic
   Loaded only on templates/dashboard.html.
   Handles:
     - Animated stat number counters (0 → actual value)
     - Fetching 7-day chart data from /api/chart-data
     - Rendering the Chart.js line graph
============================================================================= */


/* ─────────────────────────────────────────────────────────────
   STAT COUNTER ANIMATION
   Counts each .stat-card__number from 0 up to its data-target value.
───────────────────────────────────────────────────────────── */
function animateCounters() {
  const DURATION_MS = 1000;   // total animation time
  const STEPS       = 40;     // number of update frames

  document.querySelectorAll('.stat-card__number').forEach(el => {
    const target   = parseInt(el.dataset.target, 10) || 0;
    const stepSize = Math.ceil(target / STEPS);
    let   current  = 0;

    // Do nothing if target is already 0
    if (target === 0) { el.textContent = '0'; return; }

    const interval = setInterval(() => {
      current = Math.min(current + stepSize, target);
      el.textContent = current.toLocaleString();
      if (current >= target) clearInterval(interval);
    }, DURATION_MS / STEPS);
  });
}


/* ─────────────────────────────────────────────────────────────
   7-DAY ACTIVITY CHART
   Fetches data from the /api/chart-data endpoint and renders a
   Chart.js line chart inside the <canvas id="js-chart"> element.
───────────────────────────────────────────────────────────── */
function initActivityChart() {
  const canvas = document.getElementById('js-chart');
  if (!canvas) return;

  fetch('/api/chart-data')
    .then(r => r.json())
    .then(({ labels, counts }) => {
      new Chart(canvas, {
        type : 'line',
        data : {
          labels,
          datasets: [{
            label           : 'Notifications',
            data            : counts,
            borderColor     : '#7c3aed',
            backgroundColor : 'rgba(124,58,237,0.12)',
            borderWidth     : 2.5,
            pointBackgroundColor : '#a78bfa',
            pointBorderColor     : '#7c3aed',
            pointRadius     : 5,
            pointHoverRadius: 8,
            fill            : true,
            tension         : 0.42,
          }],
        },
        options: {
          responsive : true,
          plugins    : {
            legend : { display: false },
            tooltip: {
              backgroundColor  : 'rgba(13,13,34,.95)',
              borderColor      : 'rgba(124,58,237,.4)',
              borderWidth      : 1,
              titleColor       : '#a78bfa',
              bodyColor        : '#e2e2ff',
              padding          : 10,
              displayColors    : false,
            },
          },
          scales: {
            y: {
              beginAtZero : true,
              ticks       : { color: '#6b7280', stepSize: 1, precision: 0 },
              grid        : { color: 'rgba(124,58,237,.07)' },
              border      : { display: false },
            },
            x: {
              ticks : { color: '#6b7280' },
              grid  : { color: 'rgba(124,58,237,.07)' },
              border: { display: false },
            },
          },
        },
      });
    })
    .catch(err => console.warn('Chart data fetch failed:', err));
}


/* ─────────────────────────────────────────────────────────────
   STAT CARD RIPPLE EFFECT  (on click)
   Creates a circular ripple that expands from the click point.
───────────────────────────────────────────────────────────── */
function initStatRipple() {
  // Inject keyframe once
  if (!document.getElementById('ripple-kf')) {
    const s = document.createElement('style');
    s.id = 'ripple-kf';
    s.textContent = `
      @keyframes ripple-expand {
        to { transform: scale(36); opacity: 0; }
      }
    `;
    document.head.appendChild(s);
  }

  document.querySelectorAll('.stat-card').forEach(card => {
    card.style.position = 'relative';
    card.style.overflow  = 'hidden';

    card.addEventListener('click', e => {
      const rect   = card.getBoundingClientRect();
      const ripple = document.createElement('span');

      ripple.style.cssText = `
        position : absolute;
        width    : 10px;
        height   : 10px;
        border-radius: 50%;
        background: rgba(167,139,250,.35);
        left  : ${e.clientX - rect.left - 5}px;
        top   : ${e.clientY - rect.top  - 5}px;
        transform: scale(0);
        animation: ripple-expand .55s ease-out forwards;
        pointer-events: none;
        z-index: 10;
      `;
      card.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  });
}


/* ─────────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  animateCounters();
  initActivityChart();
  initStatRipple();
});
