import { Award, CheckCircle2, Info, Star } from 'lucide-react';
import { getSubjectStyle } from '../lib/subjects';

export function SubjectBadge({
  subjectId,
  short = false,
}: {
  subjectId: string;
  short?: boolean;
}) {
  const s = getSubjectStyle(subjectId);
  const Icon = s.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap"
      style={{
        backgroundColor: s.softVar,
        color: s.textVar,
      }}
    >
      <Icon size={13} aria-hidden="true" />
      <span>{short ? s.shortLabel : s.label}</span>
    </span>
  );
}

export function StarRating({ stars }: { stars: number }) {
  if (!stars || stars <= 0) return null;
  const clamped = Math.min(5, Math.max(1, stars));
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[var(--warn-text)] bg-[var(--warn-soft)] rounded-full px-2 py-0.5 text-xs font-semibold"
      aria-label={`High-yield rating: ${clamped} out of 5 stars`}
      title={`High-yield rating: ${clamped}/5`}
    >
      {Array.from({ length: clamped }).map((_, i) => (
        <Star
          key={i}
          size={11}
          fill="currentColor"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function SourceNoteBanner({ note }: { note?: string }) {
  if (!note) return null;
  return (
    <div
      className="flex items-start gap-2.5 rounded-2xl border border-[var(--warn-border)] bg-[var(--warn-soft)] px-3.5 py-2.5 text-sm text-[var(--warn-text)]"
      role="note"
    >
      <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="m-0 leading-snug">{note}</p>
    </div>
  );
}

export function StatusPill({ status }: { status: 'correct' | 'incorrect' | 'review' }) {
  if (status === 'correct') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--success-text)]">
        <CheckCircle2 size={12} aria-hidden="true" />
        Mastered
      </span>
    );
  }
  if (status === 'review') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warn-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--warn-text)]">
        <Award size={12} aria-hidden="true" />
        Needs Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--danger-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--danger-text)]">
      Missed
    </span>
  );
}

export function ScoreRing({
  percent,
  size = 136,
  stroke = 10,
}: {
  percent: number;
  size?: number;
  stroke?: number;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(percent)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (safe / 100) * c;
  const color =
    safe >= 75 ? 'var(--success)' : safe >= 50 ? 'var(--warn)' : 'var(--danger)';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Score: ${safe} percent`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-heading text-3xl font-bold tabular-nums text-[var(--fg)]">
          {safe}%
        </span>
      </div>
    </div>
  );
}
