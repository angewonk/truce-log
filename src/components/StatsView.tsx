import { Share2 } from 'lucide-react';
import { CATEGORY_LIST, CATEGORY_META } from '../lib/constants';
import type { RoomAnalytics } from '../lib/analytics';
import type { Incident } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface StatsViewProps {
  analytics: RoomAnalytics;
  roomName: string;
  onSelectIncident: (incident: Incident) => void;
  onShareRecap: () => void;
}

export function StatsView({
  analytics,
  roomName,
  onSelectIncident,
  onShareRecap,
}: StatsViewProps) {
  const maxMonthTotal = Math.max(
    1,
    ...analytics.monthlySeries.map((m) => m.total)
  );
  const maxCategoryCount = Math.max(
    1,
    ...CATEGORY_LIST.map((cat) => analytics.counts[cat])
  );

  const threatMeterWidth = `${Math.min(100, Math.max(10, (analytics.threatLevel.level / 5) * 100))}%`;

  return (
    <div className="space-y-6 fade-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#16161A]">Scoreboard</h2>
          <p className="text-sm text-[#5C5C66]">
            Unscientific relationship forensics for {roomName}
          </p>
        </div>
        <button
          type="button"
          onClick={onShareRecap}
          className="min-h-[42px] px-4 rounded-xl bg-white border border-[#E4E4E7] text-sm font-medium text-[#16161A] hover:bg-[#F4F4F5] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          Copy recap
        </button>
      </div>

      {/* 14-day Threat Level Hero Card */}
      <section className="bg-white border border-[#E4E4E7] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="text-xs font-medium text-[#5C5C66] mb-1">
            Current 14-day forecast
          </p>
          <h3 className={`font-display text-3xl sm:text-4xl font-bold mb-2 ${analytics.threatLevel.textClass}`}>
            {analytics.threatLevel.label}
          </h3>
          <p className="text-sm text-[#5C5C66] max-w-lg mb-5">
            {analytics.threatLevel.summary}
          </p>
          <div className="w-full h-3 rounded-full bg-[#F0F0F2] overflow-hidden mb-2">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: threatMeterWidth,
                backgroundColor: analytics.threatLevel.accentColor,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#5C5C66] font-mono tabular-nums">
            <span>Level {analytics.threatLevel.level} of 5</span>
            <span>Threat index {analytics.threatLevel.score}</span>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-4 lg:border-l lg:border-[#F0F0F2] lg:pl-8">
          <div>
            <p className="text-xs text-[#5C5C66] mb-1">Current peace streak</p>
            <p className="font-mono tabular-nums text-3xl font-bold text-[#16161A]">
              {analytics.currentPeaceStreak}
            </p>
            <p className="text-xs text-[#5C5C66]">
              {analytics.currentPeaceStreak === 1 ? 'day' : 'days'} without fight/kill
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5C5C66] mb-1">Longest streak</p>
            <p className="font-mono tabular-nums text-3xl font-bold text-[#16161A]">
              {analytics.longestPeaceStreak}
            </p>
            <p className="text-xs text-[#5C5C66]">
              all-time record
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5C5C66] mb-1">Average drama</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#16161A]">
              {analytics.avgSeverity || '—'}
              <span className="text-xs font-normal text-[#5C5C66] ml-0.5">/5</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5C5C66] mb-1">Peak chaos day</p>
            <p className="text-lg font-bold text-[#16161A] truncate">
              {analytics.peakChaosDay || 'None yet'}
            </p>
            {analytics.peakChaosDay && (
              <p className="text-xs text-[#5C5C66] font-mono tabular-nums">
                {analytics.peakChaosCount} event{analytics.peakChaosCount === 1 ? '' : 's'}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category breakdown bars */}
        <section className="bg-white border border-[#E4E4E7] rounded-3xl p-6">
          <h3 className="font-display text-lg font-bold text-[#16161A] mb-5">
            Breakdown by category
          </h3>
          <div className="space-y-4">
            {CATEGORY_LIST.map((cat) => {
              const meta = CATEGORY_META[cat];
              const count = analytics.counts[cat];
              const pct = Math.round((count / maxCategoryCount) * 100);
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="inline-flex items-center gap-2 font-medium text-[#16161A]">
                      <CategoryIcon category={cat} className={`w-4 h-4 ${meta.textClass}`} />
                      {meta.label}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-[#5C5C66]">
                      {count}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: count === 0 ? '0%' : `${Math.max(4, pct)}%`,
                        backgroundColor: meta.barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6-month activity chart */}
        <section className="bg-white border border-[#E4E4E7] rounded-3xl p-6 flex flex-col">
          <h3 className="font-display text-lg font-bold text-[#16161A] mb-5">
            Last 6 months
          </h3>
          <div className="flex-1 grid grid-cols-6 gap-3 items-end min-h-[180px] pt-4">
            {analytics.monthlySeries.map((month) => {
              const totalHeightPct = (month.total / maxMonthTotal) * 100;
              return (
                <div key={month.key} className="flex flex-col items-center h-full justify-end">
                  <span className="font-mono tabular-nums text-[11px] text-[#5C5C66] mb-1.5">
                    {month.total || ''}
                  </span>
                  <div className="w-full max-w-[36px] h-32 rounded-xl bg-[#F4F4F5] flex flex-col-reverse overflow-hidden">
                    {month.total > 0 && (
                      <div
                        className="w-full flex flex-col-reverse"
                        style={{ height: `${Math.max(10, totalHeightPct)}%` }}
                      >
                        {month.kill > 0 && (
                          <div
                            style={{
                              flex: month.kill,
                              backgroundColor: CATEGORY_META.kill.barColor,
                            }}
                          />
                        )}
                        {month.fight > 0 && (
                          <div
                            style={{
                              flex: month.fight,
                              backgroundColor: CATEGORY_META.fight.barColor,
                            }}
                          />
                        )}
                        {month.annoy > 0 && (
                          <div
                            style={{
                              flex: month.annoy,
                              backgroundColor: CATEGORY_META.annoy.barColor,
                            }}
                          />
                        )}
                        {month.truce > 0 && (
                          <div
                            style={{
                              flex: month.truce,
                              backgroundColor: CATEGORY_META.truce.barColor,
                            }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-[#5C5C66] mt-2">{month.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hall of Fame */}
        <section className="bg-white border border-[#E4E4E7] rounded-3xl p-6">
          <h3 className="font-display text-lg font-bold text-[#16161A] mb-4">
            Most dramatic moments
          </h3>
          {analytics.hallOfFame.length === 0 ? (
            <p className="text-sm text-[#5C5C66]">
              No dramatic entries yet. Your couple record is suspiciously clean.
            </p>
          ) : (
            <ul className="divide-y divide-[#F0F0F2]">
              {analytics.hallOfFame.map((item, idx) => {
                const meta = CATEGORY_META[item.category];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectIncident(item)}
                      className="w-full py-3 flex items-center gap-3 text-left hover:bg-[#FAFAFA] rounded-xl px-1.5 transition-colors cursor-pointer"
                    >
                      <span className="font-mono tabular-nums text-xs text-[#71717A] w-5">
                        0{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#16161A] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#5C5C66]">
                          <span className={meta.textClass}>{meta.shortLabel}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{item.severity}/5</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{item.date}</span>
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Offerings & Reporters */}
        <section className="bg-white border border-[#E4E4E7] rounded-3xl p-6 space-y-6">
          <div>
            <h3 className="font-display text-lg font-bold text-[#16161A] mb-3">
              Top peace offerings
            </h3>
            {analytics.topOfferings.length === 0 ? (
              <p className="text-sm text-[#5C5C66]">
                Settle an open incident with a peace offering to track what actually works.
              </p>
            ) : (
              <ul className="space-y-2">
                {analytics.topOfferings.map((o) => (
                  <li key={o.name} className="flex items-center justify-between text-sm">
                    <span className="text-[#16161A] truncate">{o.name}</span>
                    <span className="font-mono tabular-nums text-xs text-[#5C5C66] ml-3">
                      {o.count}x
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-5 border-t border-[#F0F0F2]">
            <h3 className="font-display text-lg font-bold text-[#16161A] mb-3">
              Who keeps receipts
            </h3>
            {analytics.reporterCounts.length === 0 ? (
              <p className="text-sm text-[#5C5C66]">No entries logged yet.</p>
            ) : (
              <ul className="space-y-2">
                {analytics.reporterCounts.map((rep) => (
                  <li key={rep.uid} className="flex items-center justify-between text-sm">
                    <span className="text-[#16161A] truncate">{rep.name}</span>
                    <span className="font-mono tabular-nums text-xs text-[#5C5C66] ml-3">
                      {rep.count} logged
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
