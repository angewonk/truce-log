import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  CATEGORY_LIST,
  CATEGORY_META,
  EMPTY_ILLUSTRATION,
} from '../lib/constants';
import type { Incident, IncidentCategory, Reaction } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface CalendarViewProps {
  incidents: Incident[];
  reactions: Reaction[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onOpenNewLog: (dateStr: string) => void;
  onSelectIncident: (incident: Incident) => void;
  onSeedSamples: () => Promise<void>;
  seeding: boolean;
  currentPeaceStreak: number;
  threatLabel: string;
  threatScore: number;
  threatTextClass: string;
  threatBgClass: string;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({
  incidents,
  reactions,
  selectedDate,
  onSelectDate,
  onOpenNewLog,
  onSelectIncident,
  onSeedSamples,
  seeding,
  currentPeaceStreak,
  threatLabel,
  threatScore,
  threatTextClass,
  threatBgClass,
}: CalendarViewProps) {
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [categoryFilter, setCategoryFilter] = useState<IncidentCategory | 'all'>('all');
  const [emptyImgFailed, setEmptyImgFailed] = useState(false);

  const filteredIncidents = useMemo(() => {
    if (categoryFilter === 'all') return incidents;
    return incidents.filter((item) => item.category === categoryFilter);
  }, [incidents, categoryFilter]);

  const byDate = useMemo(() => {
    const map = new Map<string, Incident[]>();
    for (const item of filteredIncidents) {
      const list = map.get(item.date);
      if (list) list.push(item);
      else map.set(item.date, [item]);
    }
    return map;
  }, [filteredIncidents]);

  const reactionCountByIncident = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reactions) {
      map.set(r.incidentId, (map.get(r.incidentId) || 0) + 1);
    }
    return map;
  }, [reactions]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor));
    const end = endOfWeek(endOfMonth(monthCursor));
    return eachDayOfInterval({ start, end });
  }, [monthCursor]);

  const selectedDayIncidents = byDate.get(selectedDate) || [];
  const monthPrefix = format(monthCursor, 'yyyy-MM');
  const monthIncidentsCount = filteredIncidents.filter((i) => i.date.startsWith(monthPrefix)).length;

  const formattedSelectedDate = useMemo(() => {
    try {
      const [y, m, d] = selectedDate.split('-').map(Number);
      return format(new Date(y, m - 1, d), 'EEEE, MMM d');
    } catch {
      return selectedDate;
    }
  }, [selectedDate]);

  return (
    <div className="space-y-6 fade-enter">
      {/* Compact live summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
          <p className="text-xs text-[#5C5C66] mb-1">Peace streak</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#16161A]">
            {currentPeaceStreak}
            <span className="text-xs font-sans font-normal text-[#5C5C66] ml-1.5">
              {currentPeaceStreak === 1 ? 'day' : 'days'}
            </span>
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
          <p className="text-xs text-[#5C5C66] mb-1">14-day threat level</p>
          <p className={`text-sm font-semibold truncate ${threatTextClass}`}>
            {threatLabel}
          </p>
          <p className="font-mono tabular-nums text-xs text-[#5C5C66] mt-0.5">
            Index {threatScore}
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
          <p className="text-xs text-[#5C5C66] mb-1">Open cases</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#16161A]">
            {incidents.filter((i) => i.status !== 'settled').length}
            <span className="text-xs font-sans font-normal text-[#5C5C66] ml-1.5">active</span>
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E7] rounded-2xl p-4">
          <p className="text-xs text-[#5C5C66] mb-1">This view</p>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#16161A]">
              {monthIncidentsCount}
              <span className="text-xs font-sans font-normal text-[#5C5C66] ml-1.5">
                in {format(monthCursor, 'MMM')}
              </span>
            </p>
            <span className={`sr-only ${threatBgClass}`}>{threatLabel}</span>
          </div>
        </div>
      </div>

      {/* Category filter bar (wraps cleanly on mobile, zero horizontal scroll) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#16161A] text-white'
              : 'bg-white border border-[#E4E4E7] text-[#5C5C66] hover:text-[#16161A]'
          }`}
        >
          All ({incidents.length})
        </button>
        {CATEGORY_LIST.map((cat) => {
          const meta = CATEGORY_META[cat];
          const count = incidents.filter((i) => i.category === cat).length;
          const active = categoryFilter === cat;
          const compactLabel = cat === 'kill' ? 'Kill' : meta.shortLabel;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                active
                  ? `${meta.borderActiveClass} ${meta.textClass}`
                  : 'bg-white border-[#E4E4E7] text-[#5C5C66] hover:text-[#16161A]'
              }`}
            >
              <CategoryIcon category={cat} className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">{compactLabel}</span>
              <span className="hidden sm:inline">{meta.shortLabel}</span>
              <span className="font-mono tabular-nums opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Main 2-column calendar + agenda layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 xl:col-span-8 bg-white border border-[#E4E4E7] rounded-3xl p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4 sm:mb-5">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-[#16161A] whitespace-nowrap truncate">
              {format(monthCursor, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setMonthCursor(startOfMonth(now));
                  onSelectDate(format(now, 'yyyy-MM-dd'));
                }}
                className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 rounded-xl text-xs font-medium text-[#5C5C66] hover:text-[#16161A] hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setMonthCursor((d) => subMonths(d, 1))}
                className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-[#E4E4E7] flex items-center justify-center text-[#16161A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setMonthCursor((d) => addMonths(d, 1))}
                className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl border border-[#E4E4E7] flex items-center justify-center text-[#16161A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEKDAY_SHORT.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-medium text-[#5C5C66] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarDays.map((day) => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const dayItems = byDate.get(dateKey) || [];
              const inMonth = isSameMonth(day, monthCursor);
              const selected = dateKey === selectedDate;
              const today = isToday(day);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => onSelectDate(dateKey)}
                  aria-label={`${format(day, 'MMMM d, yyyy')}, ${dayItems.length} entries`}
                  className={`relative min-h-[46px] sm:min-h-[76px] p-1 sm:p-2 rounded-xl sm:rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#16161A] ${
                    selected
                      ? 'bg-[#16161A] text-white border-[#16161A]'
                      : today
                        ? 'bg-[#F7F7F5] text-[#16161A] border-[#16161A]/40 hover:bg-[#EFEFED]'
                        : inMonth
                          ? 'bg-white text-[#16161A] border-[#F0F0F2] hover:border-[#D4D4D8] hover:bg-[#FAFAFA]'
                          : 'bg-transparent text-[#A1A1AA] border-transparent hover:bg-[#F7F7F5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-mono tabular-nums text-xs sm:text-sm font-medium ${
                        selected ? 'text-white' : today ? 'font-bold' : ''
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                    {dayItems.length > 0 && (
                      <span
                        className={`hidden sm:inline font-mono tabular-nums text-[10px] ${
                          selected ? 'text-white/75' : 'text-[#5C5C66]'
                        }`}
                      >
                        {dayItems.length}
                      </span>
                    )}
                  </div>

                  {dayItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      {dayItems.slice(0, 3).map((item) => (
                        <span
                          key={item.id}
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: selected
                              ? item.category === 'truce'
                                ? '#6EE7B7'
                                : item.category === 'kill'
                                  ? '#FDA4AF'
                                  : item.category === 'fight'
                                    ? '#FDBA74'
                                    : '#FCD34D'
                              : CATEGORY_META[item.category].dotColor,
                          }}
                        />
                      ))}
                      {dayItems.length > 3 && (
                        <span
                          className={`text-[9px] font-mono tabular-nums leading-none ${
                            selected ? 'text-white/75' : 'text-[#5C5C66]'
                          }`}
                        >
                          +{dayItems.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-[#F0F0F2] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C5C66]">
            {CATEGORY_LIST.map((cat) => (
              <span key={cat} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: CATEGORY_META[cat].dotColor }}
                  aria-hidden="true"
                />
                {CATEGORY_META[cat].label}
              </span>
            ))}
          </div>
        </section>

        {/* Selected Day Agenda Panel */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-white border border-[#E4E4E7] rounded-3xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="min-w-0">
              <p className="text-xs text-[#5C5C66] mb-0.5">Selected day</p>
              <h3 className="font-display text-lg font-bold text-[#16161A] truncate">
                {formattedSelectedDate}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onOpenNewLog(selectedDate)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#16161A] text-white text-xs font-medium hover:bg-[#2A2A32] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Log day
            </button>
          </div>

          {selectedDayIncidents.length === 0 ? (
            <div className="py-6 text-center">
              {incidents.length === 0 && (
                <div className="w-28 h-28 mx-auto mb-3 rounded-2xl overflow-hidden bg-[#F7F7F5]">
                  {!emptyImgFailed && (
                    <img
                      src={EMPTY_ILLUSTRATION}
                      alt="Peaceful teacup and white truce flag on a calendar"
                      referrerPolicy="no-referrer"
                      onError={() => setEmptyImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              )}
              <p className="font-display text-base font-semibold text-[#16161A] mb-1">
                {incidents.length === 0 ? 'No receipts yet' : 'All quiet on this date'}
              </p>
              <p className="text-xs text-[#5C5C66] leading-relaxed mb-5 max-w-[240px] mx-auto">
                {incidents.length === 0
                  ? 'Log your first annoyance, fight, kill attempt, or truce — or load a few playful examples.'
                  : 'Either true peace prevailed or somebody forgot to log the evidence.'}
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onOpenNewLog(selectedDate)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E4E4E7] bg-[#F7F7F5] text-sm font-medium text-[#16161A] hover:bg-[#EFEFED] transition-colors cursor-pointer"
                >
                  Log something for {selectedDate.slice(5)}
                </button>
                {incidents.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={onSeedSamples}
                    className="min-h-[44px] w-full rounded-xl text-xs font-medium text-[#5C5C66] hover:text-[#16161A] hover:bg-[#F7F7F5] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {seeding ? 'Adding sample moments...' : 'Add 5 playful sample moments'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F2] -mx-2">
              {selectedDayIncidents.map((item) => {
                const meta = CATEGORY_META[item.category];
                const rCount = reactionCountByIncident.get(item.id) || 0;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectIncident(item)}
                      className="w-full text-left px-2 py-3.5 rounded-2xl hover:bg-[#F7F7F5] transition-colors flex items-start gap-3 cursor-pointer"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${meta.bgSoftClass} ${meta.textClass}`}
                      >
                        <CategoryIcon category={item.category} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#16161A] leading-snug mb-1">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#5C5C66] truncate">
                          <span className={meta.textClass}>{meta.shortLabel}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{item.severity}/5</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.status === 'settled' ? 'Settled' : item.status === 'disputed' ? 'Disputed' : 'Open'}</span>
                          {rCount > 0 && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{rCount} verdict{rCount === 1 ? '' : 's'}</span>
                            </>
                          )}
                        </p>
                        <p className="text-[11px] text-[#71717A] mt-0.5 truncate">
                          Logged by {item.reportedByName}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0 mt-2" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
