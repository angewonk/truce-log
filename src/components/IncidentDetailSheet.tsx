import React, { useEffect, useState } from 'react';
import { Check, Pencil, Share2, Trash2, X } from 'lucide-react';
import {
  ACCUSED_LABELS,
  CATEGORY_META,
  FIELD_LIMITS,
  PEACE_OFFERING_SUGGESTIONS,
  SEVERITY_LABELS,
  VERDICT_LIST,
  VERDICT_META,
} from '../lib/constants';
import type { Incident, Reaction, VerdictType } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface IncidentDetailSheetProps {
  incident: Incident | null;
  reactions: Reaction[];
  currentUid: string;
  isRoomOwner: boolean;
  onClose: () => void;
  onEdit: (incident: Incident) => void;
  onDelete: (incidentId: string) => Promise<void>;
  onFileDefense: (incidentId: string, note: string, markDisputed: boolean) => Promise<void>;
  onSettle: (incidentId: string, offering: string) => Promise<void>;
  onReact: (incidentId: string, verdict: VerdictType, isRemoving: boolean) => Promise<void>;
  onShare: (incident: Incident) => void;
}

export function IncidentDetailSheet({
  incident,
  reactions,
  currentUid,
  isRoomOwner,
  onClose,
  onEdit,
  onDelete,
  onFileDefense,
  onSettle,
  onReact,
  onShare,
}: IncidentDetailSheetProps) {
  const [defenseInput, setDefenseInput] = useState('');
  const [offeringInput, setOfferingInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!incident) return;
    setDefenseInput(incident.defenseNote || '');
    setOfferingInput(incident.peaceOffering || '');
    setConfirmDelete(false);
    setError(null);
  }, [incident]);

  if (!incident) return null;

  const meta = CATEGORY_META[incident.category];
  const isSettled = incident.status === 'settled';
  const canEdit = !isSettled && incident.reportedByUid === currentUid;
  const canDelete = incident.reportedByUid === currentUid || isRoomOwner;

  const itemReactions = reactions.filter((r) => r.incidentId === incident.id);
  const myReaction = itemReactions.find((r) => r.uid === currentUid);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-sheet-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden sheet-enter border border-[#E4E4E7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D4D4D8]" aria-hidden="true" />
        </div>

        <div className="px-5 sm:px-6 py-4 border-b border-[#F0F0F2] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium min-w-0">
            <span className={`${meta.textClass} truncate`}>{meta.label}</span>
            <span className="text-[#A1A1AA]" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#5C5C66] shrink-0">{incident.date}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onShare(incident)}
              aria-label="Share incident summary"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5C5C66] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit(incident)}
                aria-label="Edit incident"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5C5C66] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5C5C66] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6 pb-safe">
          {/* Header summary */}
          <div className="flex items-start gap-3.5">
            <div className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center ${meta.bgSoftClass} ${meta.textClass}`}>
              <CategoryIcon category={incident.category} className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="detail-sheet-title" className="font-display text-xl font-bold text-[#16161A] leading-snug mb-1.5">
                {incident.title}
              </h2>
              <p className="text-xs text-[#5C5C66] leading-relaxed">
                Severity <span className="font-mono tabular-nums font-medium text-[#16161A]">{incident.severity}/5</span>
                {' '}({incident.category === 'truce' ? 'Good gesture' : SEVERITY_LABELS[incident.severity]})
                <span aria-hidden="true"> · </span>
                Accused: {ACCUSED_LABELS[incident.accused]}
                {incident.location && (
                  <>
                    <span aria-hidden="true"> · </span>
                    {incident.location}
                  </>
                )}
              </p>
              <p className="text-xs text-[#5C5C66] mt-0.5">
                Logged by {incident.reportedByName}
                <span aria-hidden="true"> · </span>
                <span className={isSettled ? 'text-[#047857] font-medium' : incident.status === 'disputed' ? 'text-[#C2410C] font-medium' : 'text-[#16161A] font-medium'}>
                  {isSettled ? 'Settled' : incident.status === 'disputed' ? 'Disputed' : 'Open'}
                </span>
              </p>
            </div>
          </div>

          {incident.notes && (
            <div className="p-4 rounded-2xl bg-[#F7F7F5] text-sm text-[#16161A] leading-relaxed whitespace-pre-wrap">
              {incident.notes}
            </div>
          )}

          {/* Verdict Reactions */}
          <section className="pt-4 border-t border-[#F0F0F2]">
            <p className="text-xs font-medium text-[#5C5C66] mb-2.5">Drop a verdict</p>
            <div className="flex flex-wrap gap-1.5">
              {VERDICT_LIST.map((verdict) => {
                const count = itemReactions.filter((r) => r.verdict === verdict).length;
                const active = myReaction?.verdict === verdict;
                return (
                  <button
                    key={verdict}
                    type="button"
                    disabled={busy === 'react'}
                    onClick={() =>
                      runAction('react', () => onReact(incident.id, verdict, active))
                    }
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'bg-[#16161A] text-white border-[#16161A]'
                        : 'bg-white border-[#E4E4E7] text-[#16161A] hover:bg-[#F7F7F5]'
                    }`}
                  >
                    <span>{VERDICT_META[verdict].label}</span>
                    {count > 0 && (
                      <span className={`font-mono tabular-nums ${active ? 'text-white/80' : 'text-[#5C5C66]'}`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Defense Statement */}
          <section className="pt-4 border-t border-[#F0F0F2]">
            <p className="text-xs font-medium text-[#5C5C66] mb-2">
              Defense statement
            </p>
            {incident.defenseNote && (
              <div className="mb-3 p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] text-sm text-[#7C2D12]">
                <p className="leading-relaxed">&ldquo;{incident.defenseNote}&rdquo;</p>
                <p className="text-xs text-[#C2410C] mt-1">Filed by {incident.defenseByName}</p>
              </div>
            )}

            {!isSettled && (
              <div className="space-y-2.5">
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.defenseNote}
                  value={defenseInput}
                  onChange={(e) => setDefenseInput(e.target.value)}
                  placeholder="Add your side of the story or objection..."
                  className="w-full p-3 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A] resize-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy === 'defense' || !defenseInput.trim()}
                    onClick={() =>
                      runAction('defense', () => onFileDefense(incident.id, defenseInput, true))
                    }
                    className="min-h-[42px] px-4 rounded-xl border border-[#E4E4E7] bg-white text-xs font-semibold text-[#16161A] hover:bg-[#F7F7F5] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {busy === 'defense' ? 'Saving...' : 'File defense & dispute'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Settlement / Peace Offering */}
          <section className="pt-4 border-t border-[#F0F0F2]">
            <p className="text-xs font-medium text-[#5C5C66] mb-2">Resolution</p>
            {isSettled ? (
              <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46] flex items-start gap-2.5">
                <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Case settled — peace restored</p>
                  <p className="text-xs mt-0.5">
                    {incident.peaceOffering ? `Offering: ${incident.peaceOffering} · ` : ''}
                    Closed by {incident.settledByName || incident.reportedByName}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {PEACE_OFFERING_SUGGESTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setOfferingInput(item)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                        offeringInput === item
                          ? 'bg-[#ECFDF5] border-[#059669] text-[#047857]'
                          : 'bg-[#F7F7F5] border-[#E4E4E7] text-[#5C5C66] hover:text-[#16161A]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.peaceOffering}
                  value={offeringInput}
                  onChange={(e) => setOfferingInput(e.target.value)}
                  placeholder="Optional peace offering (e.g. tacos)"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A]"
                />
                <button
                  type="button"
                  disabled={busy === 'settle'}
                  onClick={() =>
                    runAction('settle', () => onSettle(incident.id, offeringInput))
                  }
                  className="w-full min-h-[46px] rounded-xl bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {busy === 'settle' ? 'Settling...' : 'Accept truce & settle case'}
                </button>
              </div>
            )}
          </section>

          {error && (
            <p className="text-xs text-[#BE123C]" role="alert">
              {error}
            </p>
          )}

          {canDelete && (
            <div className="pt-4 border-t border-[#F0F0F2] flex items-center justify-between gap-3">
              {confirmDelete ? (
                <div className="flex items-center gap-2 w-full justify-between">
                  <span className="text-xs text-[#BE123C] font-medium">Delete this entry forever?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#5C5C66] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy === 'delete'}
                      onClick={() =>
                        runAction('delete', async () => {
                          await onDelete(incident.id);
                          onClose();
                        })
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-[#BE123C] text-white text-xs font-medium hover:bg-[#9F1239] cursor-pointer disabled:opacity-60"
                    >
                      {busy === 'delete' ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[40px] px-3 -ml-3 rounded-xl text-xs font-medium text-[#BE123C] hover:bg-[#FFF1F2] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete entry
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
