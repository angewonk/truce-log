import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { CATEGORY_LIST, CATEGORY_META, VERDICT_META } from '../lib/constants';
import type { Incident, IncidentCategory, IncidentStatus, Reaction } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface FeedViewProps {
  incidents: Incident[];
  reactions: Reaction[];
  onSelectIncident: (incident: Incident) => void;
  onOpenNewLog: () => void;
}

export function FeedView({
  incidents,
  reactions,
  onSelectIncident,
  onOpenNewLog,
}: FeedViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<IncidentCategory | 'all'>('all');

  const reactionsByIncident = useMemo(() => {
    const map = new Map<string, Reaction[]>();
    for (const r of reactions) {
      const list = map.get(r.incidentId);
      if (list) list.push(r);
      else map.set(r.incidentId, [r]);
    }
    return map;
  }, [reactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.reportedByName.toLowerCase().includes(q) ||
        item.defenseNote.toLowerCase().includes(q)
      );
    });
  }, [incidents, search, statusFilter, categoryFilter]);

  return (
    <div className="space-y-5 fade-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#16161A]">Incident log</h2>
          <p className="text-sm text-[#5C5C66]">
            {filtered.length} of {incidents.length} recorded moments
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fries, bedroom, matcha..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A]"
          />
        </div>
      </div>

      {/* Interactive status + category filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#ECECE9] w-fit">
          {(['all', 'open', 'disputed', 'settled'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? 'bg-white text-[#16161A]'
                  : 'text-[#5C5C66] hover:text-[#16161A]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              categoryFilter === 'all'
                ? 'bg-[#16161A] text-white border-[#16161A]'
                : 'bg-white border-[#E4E4E7] text-[#5C5C66] hover:text-[#16161A]'
            }`}
          >
            All types
          </button>
          {CATEGORY_LIST.map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = categoryFilter === cat;
            const compactLabel = cat === 'kill' ? 'Kill' : meta.shortLabel;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? `${meta.borderActiveClass} ${meta.textClass}`
                    : 'bg-white border-[#E4E4E7] text-[#5C5C66] hover:text-[#16161A]'
                }`}
              >
                <span className="sm:hidden">{compactLabel}</span>
                <span className="hidden sm:inline">{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4E4E7] rounded-3xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#16161A] mb-1">
            Nothing matches that filter
          </p>
          <p className="text-sm text-[#5C5C66] mb-5">
            Try clearing your search or log a brand-new receipt.
          </p>
          <button
            type="button"
            onClick={onOpenNewLog}
            className="min-h-[44px] px-5 rounded-xl bg-[#16161A] text-white text-sm font-medium hover:bg-[#2A2A32] transition-colors cursor-pointer"
          >
            Log incident
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E4E4E7] rounded-3xl divide-y divide-[#F0F0F2] overflow-hidden">
          {filtered.map((item) => {
            const meta = CATEGORY_META[item.category];
            const itemReactions = reactionsByIncident.get(item.id) || [];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectIncident(item)}
                className="w-full text-left p-4 sm:p-5 hover:bg-[#FAFAFA] transition-colors flex items-start gap-3.5 sm:gap-4 cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${meta.bgSoftClass} ${meta.textClass}`}
                >
                  <CategoryIcon category={item.category} className="w-5 h-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C5C66] mb-1">
                    <span className={`font-medium ${meta.textClass}`}>{meta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Severity {item.severity}/5</span>
                    {item.location && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.location}</span>
                      </>
                    )}
                  </div>

                  <p className="text-base font-semibold text-[#16161A] leading-snug mb-1">
                    {item.title}
                  </p>

                  {item.notes && (
                    <p className="text-sm text-[#5C5C66] line-clamp-2 mb-2">{item.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5C66]">
                    <span>Logged by {item.reportedByName}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        item.status === 'settled'
                          ? 'text-[#047857] font-medium'
                          : item.status === 'disputed'
                            ? 'text-[#C2410C] font-medium'
                            : 'text-[#5C5C66]'
                      }
                    >
                      {item.status === 'settled'
                        ? item.peaceOffering
                          ? `Settled (${item.peaceOffering})`
                          : 'Settled'
                        : item.status === 'disputed'
                          ? 'Disputed — defense filed'
                          : 'Open'}
                    </span>
                    {itemReactions.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {itemReactions.map((r) => VERDICT_META[r.verdict].short).join(', ')}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0 mt-3" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
