import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ACCUSED_LABELS,
  CATEGORY_LIST,
  CATEGORY_META,
  FIELD_LIMITS,
  QUICK_PRESETS,
  SEVERITY_LABELS,
} from '../lib/constants';
import type { IncidentInput } from '../lib/firestoreApi';
import type { AccusedTarget, Incident, IncidentCategory } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface LogIncidentSheetProps {
  open: boolean;
  initialDate: string;
  editingIncident?: Incident | null;
  onClose: () => void;
  onSubmit: (input: IncidentInput, editingId?: string) => Promise<void>;
}

export function LogIncidentSheet({
  open,
  initialDate,
  editingIncident,
  onClose,
  onSubmit,
}: LogIncidentSheetProps) {
  const [category, setCategory] = useState<IncidentCategory>('annoy');
  const [severity, setSeverity] = useState<number>(2);
  const [date, setDate] = useState<string>(initialDate);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [accused, setAccused] = useState<AccusedTarget>('partner');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingIncident) {
      setCategory(editingIncident.category);
      setSeverity(editingIncident.severity);
      setDate(editingIncident.date);
      setTitle(editingIncident.title);
      setLocation(editingIncident.location);
      setNotes(editingIncident.notes);
      setAccused(editingIncident.accused);
    } else {
      setCategory('annoy');
      setSeverity(2);
      setDate(initialDate);
      setTitle('');
      setLocation('');
      setNotes('');
      setAccused('partner');
    }
    setError(null);
  }, [open, initialDate, editingIncident]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give this moment a quick title.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(
        { date, category, severity, title, notes, location, accused },
        editingIncident?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-sheet-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden sheet-enter border border-[#E4E4E7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D4D4D8]" aria-hidden="true" />
        </div>

        <div className="px-5 sm:px-6 py-4 border-b border-[#F0F0F2] flex items-center justify-between gap-4">
          <h2 id="log-sheet-title" className="font-display text-xl font-bold text-[#16161A]">
            {editingIncident ? 'Edit entry' : 'Log a moment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5C5C66] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {!editingIncident && (
            <div>
              <p className="text-xs font-medium text-[#5C5C66] mb-2">Quick presets</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => {
                      setTitle(preset.title);
                      setCategory(preset.category);
                      setSeverity(preset.severity);
                      setLocation(preset.location);
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-[#F7F7F5] border border-[#E4E4E7] text-xs text-[#16161A] hover:border-[#16161A]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {preset.title.length > 26 ? `${preset.title.slice(0, 26)}…` : preset.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-[#5C5C66] mb-2">What happened?</p>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_LIST.map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[56px] p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                      active
                        ? `${meta.borderActiveClass} ${meta.textClass}`
                        : 'border-[#E4E4E7] bg-white text-[#16161A] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <CategoryIcon category={cat} className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-semibold leading-tight">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="incident-title" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
              Headline
            </label>
            <input
              id="incident-title"
              type="text"
              maxLength={FIELD_LIMITS.incidentTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Threatened me over the last dumpling"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="incident-date" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
                Date
              </label>
              <input
                id="incident-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm font-mono tabular-nums text-[#16161A] focus:outline-none focus:border-[#16161A]"
              />
            </div>

            <div>
              <label htmlFor="incident-location" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
                Location (optional)
              </label>
              <input
                id="incident-location"
                type="text"
                maxLength={FIELD_LIMITS.incidentLocation}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Kitchen, IKEA, car..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#5C5C66]">
                {category === 'truce' ? 'Vibe strength' : 'Drama severity'}
              </span>
              <span className="text-xs font-medium text-[#16161A]">
                <span className="font-mono tabular-nums">{severity}/5</span>
                <span className="text-[#5C5C66]"> · {category === 'truce' ? 'Nice gesture' : SEVERITY_LABELS[severity]}</span>
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSeverity(lvl)}
                  className={`min-h-[42px] rounded-xl font-mono tabular-nums text-sm font-semibold border transition-colors cursor-pointer ${
                    severity === lvl
                      ? 'bg-[#16161A] text-white border-[#16161A]'
                      : 'bg-white text-[#5C5C66] border-[#E4E4E7] hover:text-[#16161A]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5C5C66] mb-2">Who caused it?</p>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F4F5]">
              {(['partner', 'self', 'both'] as AccusedTarget[]).map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => setAccused(target)}
                  className={`min-h-[38px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    accused === target
                      ? 'bg-white text-[#16161A]'
                      : 'text-[#5C5C66] hover:text-[#16161A]'
                  }`}
                >
                  {ACCUSED_LABELS[target]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="incident-notes" className="block text-xs font-medium text-[#5C5C66] mb-1.5">
              Evidence &amp; notes (optional)
            </label>
            <textarea
              id="incident-notes"
              rows={3}
              maxLength={FIELD_LIMITS.incidentNotes}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write down the exact quote before she denies it..."
              className="w-full p-3.5 rounded-xl border border-[#E4E4E7] text-sm text-[#16161A] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#16161A] resize-none"
            />
          </div>

          {error && (
            <p className="text-xs text-[#BE123C]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 pb-safe flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-2xl border border-[#E4E4E7] text-sm font-medium text-[#16161A] hover:bg-[#F7F7F5] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[48px] px-5 rounded-2xl bg-[#16161A] text-white text-sm font-semibold hover:bg-[#2A2A32] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : editingIncident ? 'Save changes' : 'Add to calendar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
