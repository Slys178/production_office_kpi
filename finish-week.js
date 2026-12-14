/**
 * This-week finish day prediction module.
 * Uses actual pace (stairs per hour) when available; falls back to capacity targets.
 * Night shift (AS): work week is Sun–Wed nights.
 */
import { CONFIG } from "./config.js";
import { mondayOf, dayBucket, sameDay, fmtDate, fmtDateShort, hoursForDate, workDaysForPerson } from "./utils.js";
import { getCodeForPerson, targetFor, isAbsenceCode, statusLabel, hoursLostForCode } from "./data.js";

const PEOPLE = CONFIG.people;

/** Typical office start time used to estimate hours elapsed today. */
const DAY_START_HOUR = 7;
const DAY_START_MIN = 30;

function getLoggedInUser() {
  try {
    return localStorage.getItem("userName") || localStorage.getItem("kpiUser") || "SA";
  } catch (_) {
    return "SA";
  }
}

function hoursElapsedToday(now) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), DAY_START_HOUR, DAY_START_MIN);
  const ms = Math.max(0, now - start);
  return ms / (1000 * 60 * 60);
}

/** Open stairs (no green tick) with delivery in the week after this work week. */
function openDemandStairs(stairEntries, forecastEntries, today) {
  const workMon = mondayOf(today);
  const demandMon = new Date(workMon);
  demandMon.setDate(workMon.getDate() + 7);
  const demandEnd = new Date(demandMon);
  demandEnd.setDate(demandMon.getDate() + 7);

  let total = 0;
  let count = 0;
  const all = [].concat(stairEntries || [], forecastEntries || []);
  all.forEach(function (e) {
    if (e.isCompleted) return;
    const d = e.deliveryDate || e.date;
    if (!d) return;
    const t = d instanceof Date ? d : new Date(d);
    if (isNaN(t.getTime())) return;
    if (t >= demandMon && t < demandEnd) {
      const n = Number(e.stairs) || 0;
      if (n > 0) {
        total += n;
        count += 1;
      }
    }
  });
  return {
    stairs: Math.round(total),
    loadCount: count,
    demandMonday: demandMon,
    demandEnd: new Date(demandMon.getFullYear(), demandMon.getMonth(), demandMon.getDate() + 4),
  };
}

export function renderCurrentWeekFinish(stairEntries, holidayIndex, today) {
  const container = document.getElementById("currentWeekFinish");
  if (!container || !holidayIndex || !today) return;

  const viewer = getLoggedInUser();
  const monday = mondayOf(today);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const elapsedToday = hoursElapsedToday(today);

  const personStats = [];

  PEOPLE.forEach((person) => {
    if (person.initials === CONFIG.excludeFromKpiDisplay) return;

    // Day shift: Mon–Fri. Night shift (AS): Sun–Wed of this office week.
    const days = workDaysForPerson(monday, person.initials, CONFIG.hours);

    let weekTarget = 0;
    let actualSoFar = 0;
    const dayInfo = [];

    days.forEach((day) => {
      const code = getCodeForPerson(holidayIndex, person.holidayName, day);
      const dayTarget = targetFor(person.initials, day, code);
      const dayActual = (stairEntries || [])
        .filter((e) => e.initials === person.initials && sameDay(e.date, day))
        .reduce((s, e) => s + (e.stairs || 0), 0);

      weekTarget += dayTarget;
      if (day <= todayStart) actualSoFar += dayActual;

      const isPast = day < todayStart;
      const isToday = sameDay(day, todayStart);
      const fullHours = hoursForDate(person.initials, day, CONFIG.hours);
      const remainingHoursToday = isToday
        ? Math.max(0, fullHours - elapsedToday)
        : fullHours;

      dayInfo.push({
        day,
        target: dayTarget,
        actual: dayActual,
        code,
        remainingHours: isPast ? 0 : remainingHoursToday,
        fullHours,
        isPast,
        isToday,
        remainingCapacity: isPast ? 0 : dayTarget,
        available: dayTarget > 0,
      });
    });

    const remaining = Math.max(0, weekTarget - actualSoFar);

    let pace = CONFIG.baseRate;
    let paceSource = "target";
    const hoursWorkedSoFar = dayInfo
      .filter((di) => di.isPast || di.isToday)
      .reduce((s, di) => s + (di.isToday ? elapsedToday : di.fullHours), 0);
    if (hoursWorkedSoFar > 0.5 && actualSoFar > 0) {
      pace = actualSoFar / hoursWorkedSoFar;
      paceSource = "actual";
    }

    let finishLabel = "—";
    let finishDay = null;
    if (weekTarget === 0) {
      finishLabel = "Off this week";
    } else if (remaining <= 0) {
      finishLabel = "Target met";
    } else if (pace > 0) {
      let left = remaining;
      for (const di of dayInfo) {
        if (di.isPast) continue;
        const hrs = di.isToday ? di.remainingHours : di.fullHours;
        if (hrs <= 0 || !di.available) continue;
        const canDo = pace * hrs;
        if (left <= canDo) {
          finishDay = di.day;
          finishLabel = di.day.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "short",
          });
          left = 0;
          break;
        }
        left -= canDo;
      }
      if (left > 0) finishLabel = "Won't hit target this week";
    }

    personStats.push({
      person,
      weekTarget,
      actualSoFar,
      remaining,
      finishLabel,
      finishDay,
      dayInfo,
      fullyOff: weekTarget === 0,
      remainingCapacityTotal: dayInfo.reduce((s, di) => s + di.remainingCapacity, 0),
      pace,
      paceSource,
    });
  });

  const teamWeekTarget = personStats.reduce((s, p) => s + p.weekTarget, 0);
  const teamActual = personStats.reduce((s, p) => s + p.actualSoFar, 0);
  const teamRemCap = personStats.reduce((s, p) => s + p.remainingCapacityTotal, 0);
  const anyoneUsingPace = personStats.some((p) => p.paceSource === "actual");

  let teamFinishLabel = "—";
  {
    let left = Math.max(0, teamWeekTarget - teamActual);
    if (left <= 0) teamFinishLabel = "Targets met";
    else {
      const teamPace = anyoneUsingPace
        ? personStats.filter((p) => p.paceSource === "actual").reduce((s, p) => s + p.pace, 0) /
          Math.max(1, personStats.filter((p) => p.paceSource === "actual").length)
        : CONFIG.baseRate;
      for (let i = 0; i < 5; i++) {
        const day = new Date(monday);
        day.setDate(monday.getDate() + i);
        if (day < todayStart) continue;
        const dayCap = personStats.reduce((s, p) => {
          const di = p.dayInfo.find((d) => sameDay(d.day, day));
          return s + (di ? (di.isToday ? di.remainingHours : di.fullHours) * p.pace : 0);
        }, 0);
        if (dayCap <= 0) continue;
        if (left <= dayCap) {
          teamFinishLabel = day.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "short",
          });
          left = 0;
          break;
        }
        left -= dayCap;
      }
      if (left > 0) teamFinishLabel = "Won't hit target this week";
    }
  }

  const openDemand = openDemandStairs(
    stairEntries,
    window._forecastEntries || [],
    today
  );

  let teamBannerClass = "ok";
  let teamBannerText = "🎯 Week targets already met";
  if (teamActual < teamWeekTarget) {
    teamBannerText =
      teamRemCap >= teamWeekTarget - teamActual
        ? "On track"
        : "⚠️ Short of capacity this week";
    if (teamRemCap < teamWeekTarget - teamActual) teamBannerClass = "warn";
  }

  const visible = personStats.filter((ps) => {
    if (CONFIG.hideIndividualKpi && CONFIG.hideIndividualKpi.includes(ps.person.initials))
      return false;
    if (viewer === "SA" || viewer === "admin") return true;
    return ps.person.initials === viewer;
  });

  let html =
    `<div class="finish-team-banner ${teamBannerClass}">` +
    `<div><strong>${teamBannerText}</strong></div>` +
    `<div>Team done <strong>${teamActual}</strong> of <strong>${teamWeekTarget}</strong>` +
    ` · Capacity left <strong>${teamRemCap}</strong>` +
    (anyoneUsingPace ? " · <em>using actual pace</em>" : " · <em>using target rate</em>") +
    ` · Est. finish: <strong>${teamFinishLabel}</strong></div></div>`;

  html += '<div class="finish-person-grid">';
  visible.forEach((ps) => {
    const {
      person,
      weekTarget,
      actualSoFar,
      remaining,
      finishLabel,
      dayInfo,
      fullyOff,
      remainingCapacityTotal,
      pace,
      paceSource,
    } = ps;

    let badgeClass = "ok";
    let badgeText = finishLabel;
    if (fullyOff) {
      badgeClass = "off";
      badgeText = "Off this week";
    } else if (remaining <= 0) {
      badgeClass = "done";
      badgeText = "Target met";
    } else if (finishLabel.indexOf("Won't") === 0) {
      badgeClass = "warn";
    }

    const dayChips = dayInfo
      .map((di) => {
        const name = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][di.day.getDay()];
        let cls = "";
        let tip = di.actual + " / " + di.target;
        if (di.fullyOff || !di.available) {
          cls = "off";
          tip = "No capacity";
        } else if (di.isPast && di.actual >= di.target && di.target > 0) cls = "done";
        else if (di.isToday) cls = "today";
        return `<span class="day-chip ${cls}" title="${tip}">${name} ${di.actual}/${di.target}</span>`;
      })
      .join("");

    html +=
      `<div class="finish-person-card" style="border-top:3px solid ${person.color}">` +
      `<div class="fp-head"><strong>${person.initials}</strong>` +
      `<span class="fp-badge ${badgeClass}">${badgeText}</span></div>` +
      `<div class="fp-rows">` +
      `<div><span>Week target</span><span>${weekTarget}</span></div>` +
      `<div><span>Done so far</span><span>${actualSoFar}</span></div>` +
      `<div><span>Remaining</span><span>${remaining}</span></div>` +
      `<div><span>Capacity left</span><span>${remainingCapacityTotal}</span></div>` +
      `<div><span>Pace</span><span>${pace.toFixed(1)}/hr (${paceSource === "actual" ? "from this week" : "target rate"})</span></div>` +
      `</div>` +
      `<div class="fp-days">${dayChips}</div>` +
      `</div>`;
  });
  html += "</div>";

  container.innerHTML = html;
}

window.renderCurrentWeekFinish = renderCurrentWeekFinish;
