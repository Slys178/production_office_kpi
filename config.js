/**
 * Application configuration
 * Keep all magic numbers, sheet IDs, API credentials and static data here.
 */

export const CONFIG = {
  // Google Sheets
  sheets: {
    projectTracking: {
      id: "15aEtpNIDILzw_2n_KYWkBCefakqSt36jzGWredct3J4",
      gid: "1766737074",
    },
    holidays: {
      id: "1Mnbpg062XWXI3aUIakErWTb94BgZ-wwUSLtNoWNXpDw",  // Staircraft Ops App – LIVE
      gid: "1374280210",  // Production Office Holidays 2026
    },
    errors: {
      id: "1D5UT_gjWHN3LHHa0E1RfaWHuHB6badAVk80tB5tawns",
      gid: "360224276",
    },
    replacementParts: {
      id: "1my_N8O8D7d_UGODBMGxJNmTXvaH41mGtF7Q4Z7GQ9J4",
      gid: "0",
    },
    secondFix: {
      id: "1Mnbpg062XWXI3aUIakErWTb94BgZ-wwUSLtNoWNXpDw",  // Staircraft Ops App – LIVE
      gidDaily: "1668712970",  // 2nd Fix Daily Figures
      rosterTab: "Roster",
      // Managers mark In/Half/Out in the app; stored here so the TV sees the same state
      attendanceTab: "2nd Fix AppInToday",
    },
    incidents: {
      id: "1DUpbMPbQFDFMSEZ4OiJDqy3mOd1WDAOZJgFyBQfH6B8",
      gid: "0",
    },
  },

  incidents: {
    writeSheetId: "1DUpbMPbQFDFMSEZ4OiJDqy3mOd1WDAOZJgFyBQfH6B8",
    writeRange: "Form responses 1!A:AB",
    driveFolderId: "",
  },

  drive: {
    clientId: "965947227076-hrls555o1pv7coftc80qng6chgtf0sh7.apps.googleusercontent.com",
    apiKey: "AIzaSyDxn2lFqZ0MeJR5ZkZrqpEnauq0j_EYlOI",
    scopes: "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.readonly",
  },

  people: [
    { initials: "SF", name: "Simon Faulks",        holidayName: "Simon Faulks",        color: "#4a90e2" },
    { initials: "LA", name: "Liam Aiello",          holidayName: "Liam Aiello",          color: "#2ecc71" },
    { initials: "AS", name: "Adam Stanislawski",    holidayName: "Adam Stanislawski",    color: "#f5a623" },
    { initials: "DF", name: "Dominika Formanowicz", holidayName: "Dominika Formanowicz", color: "#e74c3c" },
    { initials: "DK", name: "Dave King",            holidayName: "Dave King",            color: "#1abc9c" },
    { initials: "SA", name: "Simon Askew",          holidayName: "Simon Askew",          color: "#9b59b6" },
  ],

  // Day-shift: MonThu + Fri buckets.
  // Night-shift (AS): explicit days — Sun–Wed nights @ 10.625h = 42.5h/week (Thu/Fri off).
  hours: {
    SF: { MonThu: 9, Fri: 6.5 },
    LA: { MonThu: 9, Fri: 6.5 },
    AS: { Sun: 10.625, Mon: 10.625, Tue: 10.625, Wed: 10.625, Thu: 0, Fri: 0 },
    DF: { MonThu: 6, Fri: 3.5 },
    DK: { MonThu: 9, Fri: 6.5 },
    SA: { MonThu: 0, Fri: 0 },
  },

  baseRate: 53 / 9,
  fullDayTarget: 53,
  refreshMs: 3 * 60 * 1000,
  forecastWeeks: 8,
  trendWeeks: 4,
  defaultWeeklyStairs: 770,
  loadsPageSize: 12,
  excludeFromKpiDisplay: "SA",
  hideIndividualKpi: ["DK"],
  temporaryHelperLastWeek: {
    DK: "2026-10-19",
  },
};

/** @typedef {typeof CONFIG.people[number]} Person */
/** @typedef {keyof typeof CONFIG.hours} PersonInitials */
