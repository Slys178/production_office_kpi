/**
 * Shared utility helpers — dates, formatting, toasts, loading overlay.
 */

/**
 * Parse sheet dates. Accepts:
 *   12/10/2026, 12-10-26  (UK day/month/year)
 *   Date(2026,9,12)       (GViz raw value, month is 0-based)
 */
export function parseUKDate(str){
  if(!str) return null;
  const s = String(str).trim();
  if(!s) return null;

  // GViz: Date(2026,9,12) — month is 0-based
  const gviz = /^Date\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
  if (gviz) {
    const y = parseInt(gviz[1], 10);
    const m = parseInt(gviz[2], 10); // 0-based
    const d = parseInt(gviz[3], 10);
    if (!y || d < 1) return null;
    return new Date(y, m, d);
  }

  const parts = s.split(/[\/\-\.]/);
  if(parts.length !== 3) return null;
  let [d,m,y] = parts.map(p=>parseInt(p,10));
  if(y < 100) y += 2000;
  if(!d || !m || !y) return null;
  return new Date(y, m-1, d);
}

export function sameDay(a,b){
  return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
}

export function mondayOf(date){
  const monday = new Date(date);
  const dow = (date.getDay()+6)%7;
  monday.setDate(date.getDate()-dow);
  monday.setHours(0,0,0,0);
  return monday;
}

export function dayBucket(date){
  const dow = date.getDay();
  if(dow===5) return 'Fri';
  if(dow>=1 && dow<=4) return 'MonThu';
  return null;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Hours scheduled for a person on a calendar date.
 * Supports per-day keys (Sun..Fri) for night shift, or MonThu/Fri buckets.
 */
export function hoursForDate(initials, date, hoursConfig) {
  const h = hoursConfig && hoursConfig[initials];
  if (!h) return 0;
  const key = DAY_NAMES[date.getDay()];
  if (Object.prototype.hasOwnProperty.call(h, key)) {
    return Number(h[key]) || 0;
  }
  const bucket = dayBucket(date);
  if (!bucket) return 0;
  return Number(h[bucket]) || 0;
}

/** True if this person has Sunday hours (night-shift week starting Sunday). */
export function isNightShiftPerson(initials, hoursConfig) {
  const h = hoursConfig && hoursConfig[initials];
  return !!(h && Object.prototype.hasOwnProperty.call(h, 'Sun') && Number(h.Sun) > 0);
}

/**
 * Work days for a Mon-start office week.
 * Day shift: Mon–Fri. Night shift (AS): previous Sunday + Mon–Wed.
 */
export function workDaysForPerson(weekStartMonday, initials, hoursConfig) {
  const days = [];
  if (isNightShiftPerson(initials, hoursConfig)) {
    const sun = new Date(weekStartMonday);
    sun.setDate(weekStartMonday.getDate() - 1);
    for (let i = 0; i < 4; i++) {
      const d = new Date(sun);
      d.setDate(sun.getDate() + i);
      days.push(d);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const d = new Date(weekStartMonday);
      d.setDate(weekStartMonday.getDate() + i);
      days.push(d);
    }
  }
  return days;
}

export function fmtDate(d){
  return d.toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short'});
}

export function fmtDateShort(d){
  return d.toLocaleDateString('en-GB', {day:'numeric', month:'short'});
}

export function showToast(message, type = "info", duration = 4000) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.cssText = `
      position: fixed; bottom: 24px; right: 24px; z-index: 9999;
      display: flex; flex-direction: column; gap: 8px; max-width: 360px;
    `;
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  const colors = {
    info: "var(--blue)",
    success: "var(--green)",
    error: "var(--red)",
    warning: "var(--amber)",
  };
  toast.style.cssText = `
    background: var(--card); border: 1px solid ${colors[type] || colors.info};
    border-radius: 10px; padding: 12px 16px; color: var(--text);
    box-shadow: 0 4px 20px rgba(0,0,0,0.25); font-size: 0.875rem;
    animation: toastIn 0.25s ease;
  `;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

export function showLoading(show = true) {
  let el = document.getElementById("global-loading");
  if (show) {
    if (!el) {
      el = document.createElement("div");
      el.id = "global-loading";
      el.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.4);
        display: flex; align-items: center; justify-content: center; z-index: 9998;
      `;
      el.innerHTML = `<div style="background:var(--card);padding:20px 32px;border-radius:12px;color:var(--text)">Loading…</div>`;
      document.body.appendChild(el);
    }
    el.style.display = "flex";
  } else if (el) {
    el.style.display = "none";
  }
}
