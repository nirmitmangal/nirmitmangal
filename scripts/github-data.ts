export interface ContributionDay {
  date: string;
  contributionCount: number;
  weekday?: number;
  level?: number;
  color?: string;
}

export interface ContributionWeek {
  contributionDays: ContributionDay[];
}

export interface ContributionSummary {
  available: boolean;
  totalContributions: number;
  currentStreak: number;
  longestStreak: number;
  longestStreakStart: string | null;
  longestStreakEnd: string | null;
  mostActiveMonth: { label: string; count: number } | null;
  periodStart: string | null;
  periodEnd: string | null;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeContributionSummary(
  weeks: ContributionWeek[],
  reportedTotal?: number | null
): ContributionSummary {
  const days = (weeks || [])
    .flatMap((w) => w.contributionDays || [])
    .filter((d) => Boolean(d?.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (days.length === 0) {
    return {
      available: false,
      totalContributions: 0,
      currentStreak: 0,
      longestStreak: 0,
      longestStreakStart: null,
      longestStreakEnd: null,
      mostActiveMonth: null,
      periodStart: null,
      periodEnd: null,
    };
  }

  let summedTotal = 0;
  let longestStreak = 0;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;
  let run = 0;
  let runStart: string | null = null;
  const monthTotals = new Map<string, number>();

  for (const day of days) {
    const count = Math.max(0, Number(day.contributionCount ?? 0));
    summedTotal += count;

    const ym = day.date.slice(0, 7);
    monthTotals.set(ym, (monthTotals.get(ym) || 0) + count);

    if (count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longestStreak) {
        longestStreak = run;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  // Current streak: consecutive days > 0 ending on the latest day (or yesterday if latest day is 0)
  let currentStreak = 0;
  let idx = days.length - 1;
  if (idx >= 0 && Number(days[idx].contributionCount ?? 0) === 0) {
    idx -= 1;
  }
  while (idx >= 0 && Number(days[idx].contributionCount ?? 0) > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  let mostActiveMonth: { label: string; count: number } | null = null;
  for (const [ym, count] of monthTotals.entries()) {
    if (count > 0 && (!mostActiveMonth || count > mostActiveMonth.count)) {
      const [year, monthStr] = ym.split('-');
      const mIdx = Number(monthStr) - 1;
      mostActiveMonth = {
        label: `${MONTH_SHORT[mIdx] || monthStr} ${year}`,
        count,
      };
    }
  }

  return {
    available: true,
    totalContributions:
      typeof reportedTotal === 'number' && reportedTotal >= 0 ? reportedTotal : summedTotal,
    currentStreak,
    longestStreak,
    longestStreakStart: longestStart,
    longestStreakEnd: longestEnd,
    mostActiveMonth,
    periodStart: days[0].date,
    periodEnd: days[days.length - 1].date,
  };
}

export function getContributionLevel(day: ContributionDay): 0 | 1 | 2 | 3 | 4 {
  if (typeof day.level === 'number' && day.level >= 0 && day.level <= 4) {
    return day.level as 0 | 1 | 2 | 3 | 4;
  }
  const c = Number(day.contributionCount ?? 0);
  if (c <= 0) return 0;
  if (c <= 1) return 1;
  if (c <= 3) return 2;
  if (c <= 6) return 3;
  return 4;
}
