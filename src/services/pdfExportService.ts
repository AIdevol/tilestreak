import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { FocusSession, Habit } from '../core/domain/models/habit.model';
import { HabitAnalyticsService } from '../core/services/habit-analytics.service';
import { StreakCalculatorService } from '../core/services/streak-calculator.service';
import { focusSessionService } from './focusSessionService';

/**
 * Escapes HTML characters for safe rendering inside PDF templates.
 */
function escapeHtml(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_NAMES = [
  'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun',
];

interface DayInfo {
  dayNum: number;
  dateStr: string;
  dayOfWeek: number; // 0=Mon .. 6=Sun
}

function getMonthData(date: Date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed
  const monthName = MONTH_NAMES[month];
  const monthShort = MONTH_SHORT_NAMES[month];
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days: DayInfo[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dayDate = new Date(year, month, d);
    const dayOfWeek = (dayDate.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    days.push({
      dayNum: d,
      dateStr: `${year}-${mm}-${dd}`,
      dayOfWeek,
    });
  }

  // Weeks breakdown
  const weeks: { label: string; days: DayInfo[] }[] = [];
  let currentWeek: DayInfo[] = [];

  days.forEach((dayInfo, idx) => {
    currentWeek.push(dayInfo);
    if (dayInfo.dayOfWeek === 6 || idx === days.length - 1) {
      const first = currentWeek[0].dayNum;
      const last = currentWeek[currentWeek.length - 1].dayNum;
      const label = first === last ? `${monthShort} ${first}` : `${monthShort} ${first}-${last}`;
      weeks.push({ label, days: [...currentWeek] });
      currentWeek = [];
    }
  });

  return {
    year,
    month,
    monthName,
    monthShort,
    daysInMonth,
    days,
    weeks,
  };
}

/**
 * Official Tilestreak Brand Logo SVG (3x3 grid streak mark + wordmark)
 */
function getLogoSvg(): string {
  return `
    <div style="display: flex; align-items: center; gap: 8px;">
      <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="100" height="100" rx="22.2" fill="#14171D"/>
        <!-- Inactive tiles -->
        <rect x="14" y="14" width="20" height="20" rx="5.2" fill="#232730"/>
        <rect x="40" y="14" width="20" height="20" rx="5.2" fill="#232730"/>
        <rect x="14" y="40" width="20" height="20" rx="5.2" fill="#232730"/>
        <rect x="66" y="66" width="20" height="20" rx="5.2" fill="#232730"/>
        <!-- Active ascending streak -->
        <rect x="14" y="66" width="20" height="20" rx="5.2" fill="#5BD66F" fill-opacity="0.42"/>
        <rect x="40" y="66" width="20" height="20" rx="5.2" fill="#5BD66F" fill-opacity="0.58"/>
        <rect x="40" y="40" width="20" height="20" rx="5.2" fill="#5BD66F" fill-opacity="0.74"/>
        <rect x="66" y="40" width="20" height="20" rx="5.2" fill="#5BD66F" fill-opacity="0.88"/>
        <rect x="66" y="14" width="20" height="20" rx="5.2" fill="#5BD66F"/>
      </svg>
      <span style="font-size: 17px; letter-spacing: -0.4px; line-height: 1;">
        <span style="font-weight: 600; color: #0F172A;">tile</span><span style="font-weight: 800; color: #15803D;">streak</span>
      </span>
    </div>
  `;
}

/**
 * Format missed dates nicely: e.g. "Oct 18, Oct 21" or "Oct 2, Oct 6... and 2 more"
 */
function formatMissedDates(missedDayNums: number[], monthShort: string): string {
  if (missedDayNums.length === 0) {
    return 'None! Perfect consistency this month 🔥';
  }

  const maxDisplay = 9;
  const displayed = missedDayNums.slice(0, maxDisplay).map((d) => `${monthShort} ${d}`);
  if (missedDayNums.length > maxDisplay) {
    const extra = missedDayNums.length - maxDisplay;
    return `${displayed.join(', ')} and ${extra} more`;
  }
  return displayed.join(', ');
}

/**
 * Build Single Habit Page HTML (used on page 2, 3, etc.)
 */
function buildHabitPageHtml(
  habit: Habit,
  monthData: ReturnType<typeof getMonthData>,
  pageNum: number,
  totalPages: number,
  focusHistory: FocusSession[] = []
): string {
  const streakInfo = StreakCalculatorService.calculate(habit);
  const detailedStats = HabitAnalyticsService.calculateDetailedStats(habit);
  const { monthName, monthShort, year, days, weeks } = monthData;

  // Month stats for this habit
  let completedDaysCount = 0;
  const missedDayNums: number[] = [];
  const weekdayCompletions = [0, 0, 0, 0, 0, 0, 0]; // Mon..Sun

  days.forEach((dayInfo) => {
    const isDone = Boolean(habit.completedDates?.[dayInfo.dateStr]);
    if (isDone) {
      completedDaysCount++;
      weekdayCompletions[dayInfo.dayOfWeek]++;
    } else {
      missedDayNums.push(dayInfo.dayNum);
    }
  });

  const completionPercent = Math.round((completedDaysCount / days.length) * 100);

  // Strongest day
  let maxWeekdayCount = 0;
  let strongestWeekdayIdx = 0;
  weekdayCompletions.forEach((count, idx) => {
    if (count > maxWeekdayCount) {
      maxWeekdayCount = count;
      strongestWeekdayIdx = idx;
    }
  });
  const strongestWeekdayName = WEEKDAY_NAMES[strongestWeekdayIdx];

  // Notes for this habit in this month
  const monthPrefix = `${year}-${String(monthData.month + 1).padStart(2, '0')}`;
  const monthNotes = Object.entries(habit.notes || {})
    .filter(([dateStr, text]) => dateStr.startsWith(monthPrefix) && Boolean(text && text.trim()))
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB));

  // Calendar matrix
  const firstDayOfWeek = days[0].dayOfWeek; // 0=Mon .. 6=Sun
  let calendarCellsHtml = '';
  // Leading empty cells
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCellsHtml += `<div class="cal-day cal-empty"></div>`;
  }
  // Days of month
  days.forEach((dayInfo) => {
    const isDone = Boolean(habit.completedDates?.[dayInfo.dateStr]);
    if (isDone) {
      calendarCellsHtml += `
        <div class="cal-day cal-done" style="background-color: ${habit.color}; color: #FFFFFF;">
          ${dayInfo.dayNum}
        </div>
      `;
    } else {
      calendarCellsHtml += `
        <div class="cal-day cal-missed">
          ${dayInfo.dayNum}
        </div>
      `;
    }
  });

  // Week by week rows
  const weekRowsHtml = weeks
    .map((w) => {
      let weekDone = 0;
      w.days.forEach((d) => {
        if (habit.completedDates?.[d.dateStr]) weekDone++;
      });
      const weekPct = Math.round((weekDone / w.days.length) * 100);
      return `
        <div class="week-row">
          <div class="week-label">${escapeHtml(w.label)}</div>
          <div class="week-bar-bg">
            <div class="week-bar-fill" style="width: ${weekPct}%; background-color: ${habit.color};"></div>
          </div>
          <div class="week-ratio">${weekDone}/${w.days.length}</div>
        </div>
      `;
    })
    .join('');

  // Strongest day chart bars
  const dayBarsHtml = WEEKDAY_NAMES.map((name, idx) => {
    const count = weekdayCompletions[idx];
    const isStrongest = idx === strongestWeekdayIdx && maxWeekdayCount > 0;
    const heightPercent = maxWeekdayCount > 0 ? Math.max(16, Math.round((count / maxWeekdayCount) * 100)) : 16;
    const barBg = isStrongest ? habit.color : `${habit.color}33`;
    return `
      <div class="strong-day-col">
        <div class="strong-day-bar-wrap">
          <div class="strong-day-bar" style="height: ${heightPercent}%; background-color: ${barBg};"></div>
        </div>
        <div class="strong-day-letter">${name.charAt(0)}</div>
      </div>
    `;
  }).join('');

  // Days missed formatted
  const missedFormatted = formatMissedDates(missedDayNums, monthShort);

  // In your words (Notes)
  const notesHtml =
    monthNotes.length > 0
      ? monthNotes
          .map(([dateStr, text]) => {
            const dayNum = parseInt(dateStr.split('-')[2], 10);
            return `
              <div class="note-card">
                <div class="note-text">${escapeHtml(text)}</div>
                <div class="note-date">${monthShort} ${dayNum}</div>
              </div>
            `;
          })
          .join('')
      : `<div class="empty-notes-card">No reflections recorded for this habit this month.</div>`;

  // Goal & reminder subtitle
  const goalStr =
    habit.frequency.type === 'weekly'
      ? `Goal: ${habit.frequency.targetDaysPerWeek} days / week`
      : 'Goal: Every day';
  const reminderStr = habit.reminderTime
    ? ` · Reminder: ${escapeHtml(habit.reminderTime)}`
    : habit.reminders?.[0]?.time
    ? ` · Reminder: ${escapeHtml(habit.reminders[0].time)}`
    : '';

  // Focus sessions for this habit during this month
  const monthFocusSessions = (focusHistory || []).filter((s) => {
    if (s.habitId !== habit.id) return false;
    const sDate = new Date(s.startedAt);
    const sPrefix = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
    return sPrefix === monthPrefix;
  });

  const completedSessions = monthFocusSessions.filter((s) => s.completed);
  const cancelledSessions = monthFocusSessions.filter((s) => !s.completed);

  const totalFocusSeconds = monthFocusSessions.reduce((acc, s) => {
    if (s.completed) {
      return acc + s.targetMinutes * 60;
    }
    return acc + (s.elapsedSeconds || 0);
  }, 0);

  const totalFocusMinutes = Math.round(totalFocusSeconds / 60);
  const focusHours = (totalFocusMinutes / 60).toFixed(1);

  let focusAccountabilityHtml = '';
  if (monthFocusSessions.length > 0) {
    const cancelledListHtml =
      cancelledSessions.length > 0
        ? `
          <div class="cancelled-sessions-list">
            <div class="cancelled-header-label">Early Cancellation &amp; Resistance Log:</div>
            ${cancelledSessions
              .map((s) => {
                const sDate = new Date(s.startedAt);
                const timeStr = sDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const dateStr = `${MONTH_SHORT_NAMES[sDate.getMonth()]} ${sDate.getDate()} · ${timeStr}`;
                const elapsedM = Math.floor((s.elapsedSeconds || 0) / 60);
                const elapsedS = (s.elapsedSeconds || 0) % 60;
                const timeSpent = `${elapsedM}m ${elapsedS}s`;
                const reason = s.quitReason || 'Unspecified';
                const notes = s.quitNotes?.trim() ? `"${escapeHtml(s.quitNotes)}"` : 'No reflection notes entered';
                return `
                  <div class="cancelled-card">
                    <div class="cancelled-card-top">
                      <span class="cancelled-date">${dateStr}</span>
                      <span class="cancelled-badge">${escapeHtml(reason)}</span>
                    </div>
                    <div class="cancelled-time-info">
                      Stopped after <strong>${timeSpent}</strong> (Target: ${s.targetMinutes}m)
                    </div>
                    <div class="cancelled-note-quote">
                      ${notes}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : `
          <div class="focus-empty-cancelled">
            <span style="font-weight: 700;">✓ 100% Focus Discipline:</span> All ${completedSessions.length} focus session(s) completed without early cancellation!
          </div>
        `;

    focusAccountabilityHtml = `
      <div class="section-block" style="margin-top: 10px;">
        <div class="section-heading">Focus Sessions &amp; Cancellation Audit</div>
        <div class="focus-summary-box">
          <div class="focus-summary-stat">
            <span class="focus-num">${focusHours}h</span>
            <span class="focus-lbl">Total Focused</span>
          </div>
          <div class="focus-summary-stat">
            <span class="focus-num" style="color: #10B981;">${completedSessions.length}</span>
            <span class="focus-lbl">Completed</span>
          </div>
          <div class="focus-summary-stat">
            <span class="focus-num" style="color: ${cancelledSessions.length > 0 ? '#EF4444' : '#10B981'};">${cancelledSessions.length}</span>
            <span class="focus-lbl">Cancelled Early</span>
          </div>
        </div>
        ${cancelledListHtml}
      </div>
    `;
  }

  return `
    <div class="page-container">
      <!-- Header -->
      <div class="page-top-header">
        ${getLogoSvg()}
        <div class="page-top-meta">
          <div class="meta-title">${escapeHtml(habit.name)}</div>
          <div class="meta-month">${monthName} ${year}</div>
        </div>
      </div>

      <!-- Hero Habit Banner -->
      <div class="habit-hero-card" style="background-color: ${habit.tintColor || '#F0FDF4'}; border-color: ${habit.color}22;">
        <div class="hero-habit-title-row">
          <span class="hero-dot" style="background-color: ${habit.color};"></span>
          <span class="hero-habit-name">${escapeHtml(habit.name)}</span>
        </div>
        <div class="hero-habit-subtitle">${escapeHtml(goalStr)}${escapeHtml(reminderStr)}</div>
      </div>

      <!-- 4 Stat Cards Row -->
      <div class="stats-four-row">
        <div class="stat-box stat-box-primary" style="background-color: ${habit.color};">
          <div class="stat-box-num">${completionPercent}%</div>
          <div class="stat-box-lbl" style="color: rgba(255, 255, 255, 0.9);">of the month</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-num">${completedDaysCount}</div>
          <div class="stat-box-lbl">days done</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-num">${detailedStats.bestStreak}</div>
          <div class="stat-box-lbl">best streak</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-num">${streakInfo.currentStreak}</div>
          <div class="stat-box-lbl">current streak</div>
        </div>
      </div>

      <!-- Middle 2-Column: Calendar & Week Analysis -->
      <div class="middle-split-grid">
        <!-- Left: Calendar -->
        <div class="split-col">
          <div class="section-heading">Calendar</div>
          <div class="cal-weekdays">
            <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
          </div>
          <div class="cal-days-grid">
            ${calendarCellsHtml}
          </div>
        </div>

        <!-- Right: Week by week & Strongest day -->
        <div class="split-col">
          <div class="section-heading">Week by week</div>
          <div class="weeks-list">
            ${weekRowsHtml}
          </div>

          <div class="section-heading" style="margin-top: 14px;">Strongest day</div>
          <div class="strong-day-sub">You do best on ${strongestWeekdayName}</div>
          <div class="strong-days-chart">
            ${dayBarsHtml}
          </div>
        </div>
      </div>

      <!-- Days Missed Section -->
      <div class="section-block">
        <div class="section-heading">Days missed</div>
        <div class="missed-dates-box">
          ${escapeHtml(missedFormatted)}
        </div>
      </div>

      <!-- In your words (Notes) Section -->
      <div class="section-block" style="margin-top: 10px;">
        <div class="section-heading">In your words</div>
        <div class="notes-container">
          ${notesHtml}
        </div>
      </div>

      ${focusAccountabilityHtml}

      <!-- Page Footer -->
      <div class="page-footer">
        Page ${pageNum} of ${totalPages} · Made on your phone, only for you
      </div>
    </div>
  `;
}

/**
 * Build Page 1 Monthly Summary Overview HTML
 */
function buildPage1OverviewHtml(
  habits: Habit[],
  monthData: ReturnType<typeof getMonthData>,
  totalPages: number,
  focusHistory: FocusSession[] = []
): string {
  const { monthName, monthShort, year, days } = monthData;
  const monthPrefix = `${year}-${String(monthData.month + 1).padStart(2, '0')}`;

  // Calculate focus stats across all habits
  const monthFocusSessions = focusHistory.filter((s) => {
    const sDate = new Date(s.startedAt);
    const sPrefix = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}`;
    return sPrefix === monthPrefix;
  });

  const totalFocusCompleted = monthFocusSessions.filter((s) => s.completed).length;
  const totalFocusCancelled = monthFocusSessions.filter((s) => !s.completed).length;
  const totalFocusSeconds = monthFocusSessions.reduce((acc, s) => {
    if (s.completed) return acc + s.targetMinutes * 60;
    return acc + (s.elapsedSeconds || 0);
  }, 0);
  const totalFocusHours = (Math.round(totalFocusSeconds / 60) / 60).toFixed(1);

  const focusBullet =
    monthFocusSessions.length > 0
      ? `Focus Accountability: ${totalFocusHours}h focused across ${totalFocusCompleted} completed session(s) (${totalFocusCancelled} cancelled early with reflection notes).`
      : 'Focus timer available on habits for dedicated deep work and streak protection.';

  // Calculate overall stats
  let totalCompletionsAcross = 0;
  let totalPlannedDaysAcross = 0;
  let maxStreakAcross = 0;
  let maxStreakHabitName = '';

  interface HabitSummaryItem {
    habit: Habit;
    completedDays: number;
    percent: number;
    currentStreak: number;
    bestStreak: number;
    lastDoneDate?: string;
  }

  const habitSummaries: HabitSummaryItem[] = habits.map((h) => {
    const s = StreakCalculatorService.calculate(h);
    const detailed = HabitAnalyticsService.calculateDetailedStats(h);
    let done = 0;
    let lastDone = '';

    days.forEach((d) => {
      if (h.completedDates?.[d.dateStr]) {
        done++;
        lastDone = d.dateStr;
      }
    });

    totalCompletionsAcross += done;
    totalPlannedDaysAcross += days.length;

    if (detailed.bestStreak > maxStreakAcross) {
      maxStreakAcross = detailed.bestStreak;
      maxStreakHabitName = h.name;
    }

    const pct = Math.round((done / days.length) * 100);
    return {
      habit: h,
      completedDays: done,
      percent: pct,
      currentStreak: s.currentStreak,
      bestStreak: detailed.bestStreak,
      lastDoneDate: lastDone,
    };
  });

  const overallPercent = totalPlannedDaysAcross > 0
    ? Math.round((totalCompletionsAcross / totalPlannedDaysAcross) * 100)
    : 0;

  // Smart Summary bullet points
  const sortedByPerf = [...habitSummaries].sort((a, b) => b.percent - a.percent);
  const strongest = sortedByPerf[0] || null;
  const weakest = sortedByPerf[sortedByPerf.length - 1] || null;
  const longestRun = [...habitSummaries].sort((a, b) => b.bestStreak - a.bestStreak)[0] || null;

  const strongestBullet = strongest
    ? `Strongest habit: ${escapeHtml(strongest.habit.name)}, done on ${strongest.completedDays} of ${days.length} days (${strongest.percent}%).`
    : 'Keep showing up every day to build lasting consistency.';

  const longestRunBullet = longestRun
    ? `Longest run: ${escapeHtml(longestRun.habit.name)} for ${longestRun.bestStreak} days in a row, and it is still going.`
    : 'Your streaks protect your momentum.';

  const weakestLastDoneStr = weakest?.lastDoneDate
    ? `${monthShort} ${parseInt(weakest.lastDoneDate.split('-')[2], 10)}`
    : 'start of month';

  const needsCareBullet = weakest
    ? `Needs a little care: ${escapeHtml(weakest.habit.name)} at ${weakest.percent}%, last done on ${weakestLastDoneStr}.`
    : 'Focus on small daily steps for balance.';

  const nextMonthBullet = weakest
    ? `Next month: pick one small goal for ${escapeHtml(weakest.habit.name)}, such as 3 days a week.`
    : 'Aim for steady, manageable progress next month.';

  // Habit by habit rows
  const habitRowsHtml = habitSummaries
    .map(({ habit, percent, currentStreak }) => {
      return `
        <div class="habit-row">
          <div class="habit-row-info">
            <span class="habit-color-dot" style="background-color: ${habit.color};"></span>
            <span class="habit-row-name">${escapeHtml(habit.name)}</span>
          </div>
          <div class="habit-row-bar-bg">
            <div class="habit-row-bar-fill" style="width: ${percent}%; background-color: ${habit.color};"></div>
          </div>
          <div class="habit-row-stat" style="color: ${habit.color};">${percent}%</div>
          <div class="habit-row-streak">${currentStreak} day streak</div>
        </div>
      `;
    })
    .join('');

  // Daily heatmap tiles (31 days)
  const heatmapTilesHtml = days
    .map((d) => {
      let habitsDoneOnDay = 0;
      habits.forEach((h) => {
        if (h.completedDates?.[d.dateStr]) habitsDoneOnDay++;
      });

      let bgColor = '#E2E8F0';
      if (habitsDoneOnDay === 1) bgColor = '#A7F3D0';
      else if (habitsDoneOnDay === 2) bgColor = '#4ADE80';
      else if (habitsDoneOnDay === 3) bgColor = '#22C55E';
      else if (habitsDoneOnDay >= 4) bgColor = '#15803D';

      return `<div class="month-day-tile" style="background-color: ${bgColor};"></div>`;
    })
    .join('');

  return `
    <div class="page-container">
      <!-- Header -->
      <div class="page-top-header">
        ${getLogoSvg()}
        <div class="page-top-meta">
          <div class="meta-title">Monthly summary</div>
          <div class="meta-month">${monthName} ${year}</div>
        </div>
      </div>

      <!-- Kicker & Hero Headline -->
      <div class="kicker-label">YOUR ${monthName.toUpperCase()}</div>
      <h1 class="main-headline">You showed up ${totalCompletionsAcross} times.</h1>
      <p class="main-subheadline">That is ${overallPercent}% of every day you planned. Well done.</p>

      <!-- Summary Card with Bullets -->
      <div class="summary-card">
        <div class="summary-card-title">Summary</div>
        <ul class="summary-bullets">
          <li><strong>Strongest habit:</strong> ${strongestBullet.replace('Strongest habit: ', '')}</li>
          <li><strong>Longest run:</strong> ${longestRunBullet.replace('Longest run: ', '')}</li>
          <li><strong>Needs a little care:</strong> ${needsCareBullet.replace('Needs a little care: ', '')}</li>
          <li><strong>Focus &amp; Discipline:</strong> ${focusBullet.replace('Focus Accountability: ', '')}</li>
          <li><strong>Next month:</strong> ${nextMonthBullet.replace('Next month: ', '')}</li>
        </ul>
      </div>

      <!-- 3 Stat Cards Row -->
      <div class="stats-three-row">
        <div class="stat-card-three">
          <div class="stat-three-num">${overallPercent}%</div>
          <div class="stat-three-lbl">done</div>
        </div>
        <div class="stat-card-three">
          <div class="stat-three-num">${maxStreakAcross}</div>
          <div class="stat-three-lbl">day best streak</div>
          <div class="stat-three-sub">${escapeHtml(maxStreakHabitName || 'Overall')}</div>
        </div>
        <div class="stat-card-three">
          <div class="stat-three-num">${habits.length}</div>
          <div class="stat-three-lbl">habits kept</div>
        </div>
      </div>

      <!-- Habit by habit Section -->
      <div class="section-block">
        <div class="section-heading">Habit by habit</div>
        <div class="habits-list">
          ${habitRowsHtml}
        </div>
      </div>

      <!-- Every day this month Section -->
      <div class="section-block" style="margin-top: 14px;">
        <div class="section-heading">Every day this month</div>
        <div class="section-subheading">Darker means more habits done.</div>
        <div class="month-heatmap-row">
          ${heatmapTilesHtml}
        </div>
        <div class="heatmap-labels-row">
          <span>${monthShort} 1</span>
          <span>${monthShort} ${days.length}</span>
        </div>
      </div>

      <!-- Page Footer -->
      <div class="page-footer">
        Page 1 of ${totalPages} · Made on your phone, only for you
      </div>
    </div>
  `;
}

/**
 * Common Stylesheet matching the pixel-perfect PDF design
 */
function getDocumentStyles(): string {
  return `
    @page {
      size: A4 portrait;
      margin: 14mm 16mm 14mm 16mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    html, body {
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0F172A;
      line-height: 1.4;
      font-size: 13px;
    }
    .page-container {
      page-break-after: always;
      break-after: page;
      min-height: 98vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 4px 0;
    }
    .page-container:last-child {
      page-break-after: avoid;
      break-after: avoid;
    }
    .page-top-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .page-top-meta {
      text-align: right;
    }
    .meta-title {
      font-size: 11px;
      color: #64748B;
      font-weight: 500;
    }
    .meta-month {
      font-size: 13px;
      font-weight: 700;
      color: #0F172A;
      margin-top: 2px;
    }
    .kicker-label {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #10B981;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .main-headline {
      font-size: 38px;
      font-weight: 800;
      color: #0F172A;
      letter-spacing: -0.8px;
      margin: 0 0 4px 0;
      line-height: 1.1;
    }
    .main-subheadline {
      font-size: 14px;
      color: #64748B;
      margin: 0 0 16px 0;
    }
    .summary-card {
      background-color: #F0FDF4;
      border: 1px solid #DCFCE7;
      border-radius: 16px;
      padding: 16px 20px;
      margin-bottom: 18px;
    }
    .summary-card-title {
      font-size: 17px;
      font-weight: 800;
      color: #15803D;
      margin-bottom: 10px;
    }
    .summary-bullets {
      margin: 0;
      padding-left: 18px;
      color: #166534;
      font-size: 13px;
      line-height: 1.6;
    }
    .summary-bullets li {
      margin-bottom: 4px;
    }
    .stats-three-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    .stat-card-three {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 16px 18px;
    }
    .stat-three-num {
      font-size: 34px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1;
    }
    .stat-three-lbl {
      font-size: 12px;
      color: #64748B;
      margin-top: 6px;
      font-weight: 500;
    }
    .stat-three-sub {
      font-size: 12px;
      color: #64748B;
      font-weight: 600;
      margin-top: 2px;
    }
    .section-block {
      margin-bottom: 12px;
    }
    .section-heading {
      font-size: 15px;
      font-weight: 700;
      color: #0F172A;
      margin-bottom: 10px;
    }
    .section-subheading {
      font-size: 11px;
      color: #64748B;
      margin-top: -6px;
      margin-bottom: 8px;
    }
    .habits-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .habit-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 4px 0;
    }
    .habit-row-info {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 145px;
    }
    .habit-color-dot {
      width: 10px;
      height: 10px;
      border-radius: 5px;
      flex-shrink: 0;
    }
    .habit-row-name {
      font-size: 13px;
      font-weight: 600;
      color: #0F172A;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .habit-row-bar-bg {
      flex: 1;
      height: 8px;
      background-color: #F1F5F9;
      border-radius: 4px;
      overflow: hidden;
    }
    .habit-row-bar-fill {
      height: 100%;
      border-radius: 4px;
    }
    .habit-row-stat {
      font-size: 13px;
      font-weight: 800;
      width: 42px;
      text-align: right;
    }
    .habit-row-streak {
      font-size: 11px;
      color: #64748B;
      width: 85px;
      text-align: right;
    }
    .month-heatmap-row {
      display: flex;
      gap: 4px;
      align-items: center;
      margin-top: 6px;
    }
    .month-day-tile {
      flex: 1;
      height: 22px;
      border-radius: 4px;
    }
    .heatmap-labels-row {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #94A3B8;
      margin-top: 4px;
    }
    .habit-hero-card {
      border-radius: 16px;
      padding: 18px 20px;
      border: 1px solid;
      margin-bottom: 14px;
    }
    .hero-habit-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .hero-dot {
      width: 14px;
      height: 14px;
      border-radius: 7px;
    }
    .hero-habit-name {
      font-size: 26px;
      font-weight: 800;
      color: #0F172A;
      letter-spacing: -0.4px;
    }
    .hero-habit-subtitle {
      font-size: 12px;
      color: #475569;
      margin-top: 4px;
      margin-left: 24px;
    }
    .stats-four-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 16px;
    }
    .stat-box {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 14px 14px;
    }
    .stat-box-primary {
      border: none;
    }
    .stat-box-num {
      font-size: 28px;
      font-weight: 800;
      line-height: 1;
      color: #0F172A;
    }
    .stat-box-primary .stat-box-num {
      color: #FFFFFF;
    }
    .stat-box-lbl {
      font-size: 11px;
      color: #64748B;
      margin-top: 5px;
      font-weight: 500;
    }
    .middle-split-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 16px;
    }
    .split-col {
      display: flex;
      flex-direction: column;
    }
    .cal-weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      text-align: center;
      font-size: 10px;
      font-weight: 600;
      color: #94A3B8;
      margin-bottom: 6px;
    }
    .cal-days-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 4px;
    }
    .cal-day {
      aspect-ratio: 1;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 600;
    }
    .cal-empty {
      background: transparent;
    }
    .cal-done {
      font-weight: 700;
    }
    .cal-missed {
      background-color: #F1F5F9;
      color: #94A3B8;
    }
    .weeks-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .week-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .week-label {
      font-size: 11px;
      color: #64748B;
      width: 55px;
    }
    .week-bar-bg {
      flex: 1;
      height: 7px;
      background-color: #F1F5F9;
      border-radius: 3.5px;
      overflow: hidden;
    }
    .week-bar-fill {
      height: 100%;
      border-radius: 3.5px;
    }
    .week-ratio {
      font-size: 11px;
      font-weight: 700;
      color: #0F172A;
      width: 26px;
      text-align: right;
    }
    .strong-day-sub {
      font-size: 11px;
      color: #64748B;
      margin-top: -6px;
      margin-bottom: 8px;
    }
    .strong-days-chart {
      display: flex;
      align-items: flex-end;
      height: 52px;
      gap: 8px;
      padding-top: 6px;
    }
    .strong-day-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
    }
    .strong-day-bar-wrap {
      flex: 1;
      width: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    .strong-day-bar {
      width: 80%;
      border-radius: 4px 4px 0 0;
    }
    .strong-day-letter {
      font-size: 9px;
      color: #94A3B8;
      margin-top: 4px;
      font-weight: 600;
    }
    .missed-dates-box {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 12px;
      color: #475569;
      line-height: 1.5;
    }
    .notes-container {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .note-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 12px 16px;
    }
    .note-text {
      font-size: 12px;
      color: #1E293B;
      line-height: 1.5;
    }
    .note-date {
      font-size: 10px;
      color: #94A3B8;
      margin-top: 4px;
      font-weight: 600;
    }
    .empty-notes-card {
      background: #FFFFFF;
      border: 1px dashed #CBD5E1;
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 12px;
      color: #94A3B8;
      font-style: italic;
    }
    .focus-summary-box {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 12px;
    }
    .focus-summary-stat {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 10px 12px;
      text-align: center;
    }
    .focus-num {
      font-size: 18px;
      font-weight: 800;
      color: #0F172A;
      display: block;
    }
    .focus-lbl {
      font-size: 10px;
      color: #64748B;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 2px;
      display: block;
    }
    .focus-empty-cancelled {
      background: #F0FDF4;
      border: 1px solid #DCFCE7;
      border-radius: 10px;
      padding: 10px 14px;
      font-size: 12px;
      color: #166534;
      margin-bottom: 10px;
    }
    .cancelled-sessions-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 6px;
    }
    .cancelled-header-label {
      font-size: 11px;
      font-weight: 700;
      color: #EF4444;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }
    .cancelled-card {
      background: #FEF2F2;
      border: 1px solid #FEE2E2;
      border-left: 4px solid #EF4444;
      border-radius: 10px;
      padding: 10px 14px;
    }
    .cancelled-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .cancelled-date {
      font-size: 11px;
      font-weight: 700;
      color: #991B1B;
    }
    .cancelled-badge {
      background: #FEE2E2;
      color: #B91C1C;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      border: 1px solid #FECACA;
    }
    .cancelled-time-info {
      font-size: 11px;
      color: #7F1D1D;
      margin-bottom: 4px;
    }
    .cancelled-note-quote {
      font-size: 12px;
      color: #1F2937;
      font-style: italic;
      background: rgba(255, 255, 255, 0.7);
      padding: 6px 10px;
      border-radius: 6px;
      border-left: 2px solid #FCA5A5;
      margin-top: 4px;
    }
    .page-footer {
      text-align: center;
      font-size: 10px;
      color: #94A3B8;
      padding-top: 10px;
      border-top: 1px solid #F1F5F9;
      margin-top: auto;
    }
  `;
}

/**
 * Builds the complete multi-page HTML document for all habits
 */
export function buildAllHabitsReportHtml(
  habits: Habit[],
  monthDate: Date = new Date(),
  focusHistory: FocusSession[] = []
): string {
  const monthData = getMonthData(monthDate);
  const totalPages = 1 + habits.length;

  const page1Html = buildPage1OverviewHtml(habits, monthData, totalPages, focusHistory);
  const habitPagesHtml = habits
    .map((habit, idx) => {
      const pageNum = 2 + idx;
      return buildHabitPageHtml(habit, monthData, pageNum, totalPages, focusHistory);
    })
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Tilestreak - ${monthData.monthName} ${monthData.year} Summary</title>
  <style>
    ${getDocumentStyles()}
  </style>
</head>
<body>
  ${page1Html}
  ${habitPagesHtml}
</body>
</html>
  `;
}

/**
 * Builds HTML document for a single habit report
 */
export function buildSingleHabitReportHtml(
  habit: Habit,
  monthDate: Date = new Date(),
  focusHistory: FocusSession[] = []
): string {
  const monthData = getMonthData(monthDate);
  const pageHtml = buildHabitPageHtml(habit, monthData, 1, 1, focusHistory);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(habit.name)} - ${monthData.monthName} ${monthData.year}</title>
  <style>
    ${getDocumentStyles()}
  </style>
</head>
<body>
  ${pageHtml}
</body>
</html>
  `;
}

/**
 * Generates and shares a PDF report for a single habit.
 */
export async function exportHabitPdf(habit: Habit): Promise<void> {
  const focusHistory = await focusSessionService.getHistory();
  const html = buildSingleHabitReportHtml(habit, new Date(), focusHistory);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `${habit.name} - ${MONTH_SHORT_NAMES[new Date().getMonth()]} Summary.pdf`,
    });
  }
}

/**
 * Generates and shares a PDF report for all habits.
 */
export async function exportAllHabitsPdf(habits: Habit[]): Promise<void> {
  const focusHistory = await focusSessionService.getHistory();
  const html = buildAllHabitsReportHtml(habits, new Date(), focusHistory);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `Tilestreak - Monthly Summary.pdf`,
    });
  }
}
