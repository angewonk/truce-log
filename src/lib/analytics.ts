import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns';
import type { Incident, IncidentCategory } from '../types';
import { CATEGORY_META } from './constants';

export interface ThreatLevelInfo {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  summary: string;
  score: number;
  textClass: string;
  bgClass: string;
  accentColor: string;
}

export interface RoomAnalytics {
  total: number;
  counts: Record<IncidentCategory, number>;
  openCount: number;
  disputedCount: number;
  settledCount: number;
  currentPeaceStreak: number;
  longestPeaceStreak: number;
  threatLevel: ThreatLevelInfo;
  avgSeverity: number;
  peakChaosDay: string | null;
  peakChaosCount: number;
  hallOfFame: Incident[];
  topOfferings: Array<{ name: string; count: number }>;
  monthlySeries: Array<{
    key: string;
    label: string;
    annoy: number;
    fight: number;
    kill: number;
    truce: number;
    total: number;
  }>;
  reporterCounts: Array<{ uid: string; name: string; count: number }>;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function computeThreatLevel(incidents: Incident[]): ThreatLevelInfo {
  const today = new Date();
  const cutoff = format(subDays(today, 14), 'yyyy-MM-dd');
  const recent = incidents.filter((item) => item.date >= cutoff);

  let rawScore = 0;
  for (const item of recent) {
    const meta = CATEGORY_META[item.category];
    if (item.category === 'truce') {
      rawScore += meta.weight * Math.max(1, item.severity * 0.5);
    } else {
      const statusFactor = item.status === 'settled' ? 0.55 : item.status === 'disputed' ? 1.15 : 1;
      rawScore += meta.weight * item.severity * statusFactor;
    }
  }

  const score = Math.max(0, Math.round(rawScore));

  if (score <= 4) {
    return {
      level: 1,
      label: 'Peaceful Paradise',
      summary: 'Smooth sailing over the last 14 days. Keep the snacks flowing.',
      score,
      textClass: 'text-[#047857]',
      bgClass: 'bg-[#D1FAE5]',
      accentColor: '#059669',
    };
  }
  if (score <= 12) {
    return {
      level: 2,
      label: 'Mildly Spicy',
      summary: 'A few playful annoyances on record, nothing a good meal cannot fix.',
      score,
      textClass: 'text-[#B45309]',
      bgClass: 'bg-[#FEF3C7]',
      accentColor: '#D97706',
    };
  }
  if (score <= 22) {
    return {
      level: 3,
      label: 'Proceed with Caution',
      summary: 'Elevated sass detected. Double-check your tone and share your fries.',
      score,
      textClass: 'text-[#C2410C]',
      bgClass: 'bg-[#FFEDD5]',
      accentColor: '#EA580C',
    };
  }
  if (score <= 35) {
    return {
      level: 4,
      label: 'Walk on Eggshells',
      summary: 'High drama fortnight. Consider proactive iced coffee diplomacy.',
      score,
      textClass: 'text-[#BE123C]',
      bgClass: 'bg-[#FFE4E6]',
      accentColor: '#E11D48',
    };
  }
  return {
    level: 5,
    label: 'Witness Protection',
    summary: 'Peak chaos on the calendar. File a peace offering immediately.',
    score,
    textClass: 'text-[#9F1239]',
    bgClass: 'bg-[#FECDD3]',
    accentColor: '#BE123C',
  };
}

export function computeRoomAnalytics(incidents: Incident[]): RoomAnalytics {
  const counts: Record<IncidentCategory, number> = {
    annoy: 0,
    fight: 0,
    kill: 0,
    truce: 0,
  };

  let openCount = 0;
  let disputedCount = 0;
  let settledCount = 0;
  let severitySum = 0;
  let chaosCount = 0;

  const weekdayHits = [0, 0, 0, 0, 0, 0, 0];
  const offeringMap = new Map<string, number>();
  const reporterMap = new Map<string, { uid: string; name: string; count: number }>();

  const threatDatesSet = new Set<string>();
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  for (const item of incidents) {
    counts[item.category] += 1;
    if (item.status === 'open') openCount += 1;
    if (item.status === 'disputed') disputedCount += 1;
    if (item.status === 'settled') settledCount += 1;

    if (item.category !== 'truce') {
      severitySum += item.severity;
      chaosCount += 1;
      try {
        const day = parseISO(item.date).getDay();
        if (!Number.isNaN(day)) weekdayHits[day] += 1;
      } catch {
        // ignore invalid date
      }
    }

    if (item.category === 'fight' || item.category === 'kill') {
      if (item.date <= todayStr) threatDatesSet.add(item.date);
    }

    const offering = item.peaceOffering.trim();
    if (offering) {
      offeringMap.set(offering, (offeringMap.get(offering) || 0) + 1);
    }

    const existingReporter = reporterMap.get(item.reportedByUid);
    if (existingReporter) {
      existingReporter.count += 1;
    } else {
      reporterMap.set(item.reportedByUid, {
        uid: item.reportedByUid,
        name: item.reportedByName,
        count: 1,
      });
    }
  }

  // Current peace streak = days since most recent fight/kill on or before today
  const sortedThreatDates = Array.from(threatDatesSet).sort();
  let currentPeaceStreak = 0;
  let longestPeaceStreak = 0;

  if (sortedThreatDates.length > 0) {
    const latestThreat = sortedThreatDates[sortedThreatDates.length - 1];
    try {
      currentPeaceStreak = Math.max(0, differenceInCalendarDays(today, parseISO(latestThreat)));
    } catch {
      currentPeaceStreak = 0;
    }

    for (let i = 1; i < sortedThreatDates.length; i += 1) {
      try {
        const gap = Math.max(
          0,
          differenceInCalendarDays(parseISO(sortedThreatDates[i]), parseISO(sortedThreatDates[i - 1])) - 1
        );
        if (gap > longestPeaceStreak) longestPeaceStreak = gap;
      } catch {
        // ignore
      }
    }
    if (currentPeaceStreak > longestPeaceStreak) {
      longestPeaceStreak = currentPeaceStreak;
    }
  } else if (incidents.length > 0) {
    const earliest = [...incidents].map((i) => i.date).sort()[0];
    try {
      currentPeaceStreak = Math.max(1, differenceInCalendarDays(today, parseISO(earliest)) + 1);
      longestPeaceStreak = currentPeaceStreak;
    } catch {
      currentPeaceStreak = 0;
    }
  }

  // Peak chaos weekday
  let maxWeekdayIdx = -1;
  let maxWeekdayCount = 0;
  for (let i = 0; i < weekdayHits.length; i += 1) {
    if (weekdayHits[i] > maxWeekdayCount) {
      maxWeekdayCount = weekdayHits[i];
      maxWeekdayIdx = i;
    }
  }

  // Last 6 months series
  const monthlySeries: RoomAnalytics['monthlySeries'] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const key = format(d, 'yyyy-MM');
    const label = format(d, 'MMM');
    monthlySeries.push({ key, label, annoy: 0, fight: 0, kill: 0, truce: 0, total: 0 });
  }
  const monthLookup = new Map(monthlySeries.map((m) => [m.key, m]));
  for (const item of incidents) {
    const key = item.date.slice(0, 7);
    const bucket = monthLookup.get(key);
    if (bucket) {
      bucket[item.category] += 1;
      bucket.total += 1;
    }
  }

  const hallOfFame = [...incidents]
    .filter((i) => i.category !== 'truce')
    .sort((a, b) => {
      const scoreA = a.severity * CATEGORY_META[a.category].weight;
      const scoreB = b.severity * CATEGORY_META[b.category].weight;
      return scoreB - scoreA || b.date.localeCompare(a.date);
    })
    .slice(0, 5);

  const topOfferings = Array.from(offeringMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const reporterCounts = Array.from(reporterMap.values()).sort((a, b) => b.count - a.count);

  return {
    total: incidents.length,
    counts,
    openCount,
    disputedCount,
    settledCount,
    currentPeaceStreak,
    longestPeaceStreak,
    threatLevel: computeThreatLevel(incidents),
    avgSeverity: chaosCount > 0 ? Math.round((severitySum / chaosCount) * 10) / 10 : 0,
    peakChaosDay: maxWeekdayIdx >= 0 ? WEEKDAYS[maxWeekdayIdx] : null,
    peakChaosCount: maxWeekdayCount,
    hallOfFame,
    topOfferings,
    monthlySeries,
    reporterCounts,
  };
}

export function formatIncidentShareText(incident: Incident, roomName: string): string {
  const meta = CATEGORY_META[incident.category];
  const lines = [
    `TruceLog · ${roomName}`,
    `${meta.label} (${incident.severity}/5) — ${incident.date}`,
    `"${incident.title}"`,
  ];
  if (incident.location) lines.push(`Location: ${incident.location}`);
  if (incident.notes) lines.push(`Notes: ${incident.notes}`);
  if (incident.defenseNote) lines.push(`Defense (${incident.defenseByName}): "${incident.defenseNote}"`);
  if (incident.peaceOffering) lines.push(`Peace offering: ${incident.peaceOffering}`);
  lines.push(`Status: ${incident.status}`);
  return lines.join('\n');
}
