import { useEffect, useRef, useState } from 'react';
import { Download, Monitor, Moon, RotateCcw, Sun, Upload, X } from 'lucide-react';
import {
  exportProgressJson,
  parseImportedProgress,
  type ThemePref,
} from '../lib/storage';
import type { ProgressStore } from '../types/bank';

export function SettingsDialog({
  open,
  onClose,
  themePref,
  onChangeTheme,
  progress,
  onImportProgress,
  onResetAll,
}: {
  open: boolean;
  onClose: () => void;
  themePref: ThemePref;
  onChangeTheme: (pref: ThemePref) => void;
  progress: ProgressStore;
  onImportProgress: (next: ProgressStore) => void;
  onResetAll: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      setConfirmReset(false);
      setNotice(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleExport = () => {
    const blob = new Blob([exportProgressJson(progress)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urogenital1-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ kind: 'ok', text: 'Backup downloaded.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedProgress(text);
      if (!parsed) {
        setNotice({ kind: 'err', text: 'That file is not a valid Urogenital 1 backup.' });
        return;
      }
      onImportProgress(parsed);
      setNotice({ kind: 'ok', text: `Restored ${Object.keys(parsed.items).length} item records.` });
    } catch {
      setNotice({ kind: 'err', text: 'Could not read that file.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <dialog
      ref={ref}
      className="app-dialog"
      style={{ maxWidth: 'min(92vw, 480px)' }}
      aria-labelledby="settings-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <h2 id="settings-dialog-title" className="text-lg font-bold m-0 text-[var(--fg)]">
          Preferences &amp; Data
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preferences"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-5 p-5 overflow-y-auto max-h-[70dvh]">
        <section>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2.5">
            Appearance
          </h3>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Theme preference">
            {(
              [
                { id: 'system', label: 'System', icon: Monitor },
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = themePref === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeTheme(id)}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            System follows your device Light / Dark mode automatically.
          </p>
        </section>

        <section className="border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2.5">
            Local Study Backup
          </h3>
          <p className="text-xs text-[var(--fg-muted)] mb-3">
            Progress stays strictly on this device in your browser. Export a JSON copy before clearing browser data or switching devices.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Download size={16} aria-hidden="true" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Upload size={16} aria-hidden="true" />
              Import Backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="visually-hidden"
              onChange={handleImportFile}
            />
          </div>
          {notice && (
            <p
              role="status"
              className={`mt-2.5 text-xs font-semibold ${
                notice.kind === 'ok' ? 'text-[var(--success-text)]' : 'text-[var(--danger-text)]'
              }`}
            >
              {notice.text}
            </p>
          )}
        </section>

        <section className="border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2">
            Keyboard Shortcuts
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs m-0">
            <dt className="text-[var(--fg-muted)]">Global search</dt>
            <dd className="text-right font-semibold text-[var(--fg)]">⌘K / Ctrl+K</dd>
            <dt className="text-[var(--fg-muted)]">Answer MCQ</dt>
            <dd className="text-right font-semibold text-[var(--fg)]">A–E or 1–5</dd>
            <dt className="text-[var(--fg-muted)]">Navigate questions</dt>
            <dd className="text-right font-semibold text-[var(--fg)]">← / → or Enter</dd>
            <dt className="text-[var(--fg-muted)]">Reveal essay answer</dt>
            <dd className="text-right font-semibold text-[var(--fg)]">Space / R</dd>
            <dt className="text-[var(--fg-muted)]">Flag for review</dt>
            <dd className="text-right font-semibold text-[var(--fg)]">F</dd>
          </dl>
        </section>

        <section className="border-t border-[var(--border-subtle)] pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 text-sm font-semibold text-[var(--danger-text)] cursor-pointer"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reset All Progress
            </button>
          ) : (
            <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3.5">
              <p className="text-sm font-semibold text-[var(--danger-text)] m-0">
                Clear all mastery records, flags, mock drafts, and history?
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    setNotice({ kind: 'ok', text: 'All local progress cleared.' });
                  }}
                  className="min-h-[40px] rounded-xl bg-[var(--danger)] px-4 text-xs font-bold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
}
