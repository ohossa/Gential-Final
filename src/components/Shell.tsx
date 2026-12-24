import type { ReactNode } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Home,
  Search,
  Settings,
  Stethoscope,
  Volume2,
  VolumeX,
  FileText,
} from 'lucide-react';
import { BANK } from '../lib/bank';
import { navigate, type AppRoute } from '../lib/router';

const DESKTOP_NAV: { label: string; route: string; match: (r: AppRoute) => boolean }[] = [
  { label: 'Overview', route: '#/', match: (r) => r.page === 'home' || r.page === 'subject' },
  { label: 'Cases', route: '#/cases', match: (r) => r.page === 'cases' },
  { label: 'Mocks', route: '#/mocks', match: (r) => r.page === 'mocks' || r.page === 'mock' },
  { label: '2019 Recall', route: '#/recall', match: (r) => r.page === 'recall' },
  { label: 'Cram', route: '#/cram', match: (r) => r.page === 'cram' },
  { label: 'History', route: '#/history', match: (r) => r.page === 'history' },
];

export function Shell({
  route,
  soundEnabled,
  onToggleSound,
  onOpenSearch,
  onOpenSettings,
  children,
}: {
  route: AppRoute;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  children: ReactNode;
}) {
  const hideBottomBar = route.page === 'study' || route.page === 'mock';

  return (
    <div className="min-h-svh flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-[var(--surface)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Functional layer: translucent toolbar ONLY here */}
      <header className="sticky top-0 z-40 border-b chrome-glass">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('#/');
            }}
            className="flex min-w-0 items-center gap-2.5 no-underline text-inherit shrink-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              width={34}
              height={34}
              className="rounded-[9px] shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-heading text-[15px] font-bold tracking-tight text-[var(--fg)] truncate">
                Urogenital 1
              </span>
              <span className="text-[11px] font-medium text-[var(--fg-muted)] truncate">
                ASU · Genital Bank
              </span>
            </div>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/80 p-1"
          >
            {DESKTOP_NAV.map((item) => {
              const active = item.match(route);
              return (
                <a
                  key={item.label}
                  href={item.route}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.route);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold no-underline transition ${
                    active
                      ? 'bg-[var(--fg)] text-[var(--bg)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search questions (Command K)"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer transition"
            >
              <Search size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute feedback sounds' : 'Enable feedback sounds'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer transition"
            >
              {soundEnabled ? (
                <Volume2 size={17} aria-hidden="true" />
              ) : (
                <VolumeX size={17} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open preferences and backups"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer transition"
            >
              <Settings size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={`flex-1 w-full outline-none ${hideBottomBar ? 'pb-12' : 'pb-24 lg:pb-12'}`}
      >
        {children}
      </main>

      <footer className={`border-t border-[var(--border-subtle)] bg-[var(--surface)] ${hideBottomBar ? 'pb-8' : 'pb-24 lg:pb-8'}`}>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 text-center space-y-3">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-lg sm:text-xl text-[var(--brand-text)] leading-relaxed m-0"
          >
            {BANK.meta.closingPrayer}
          </p>
          <p className="text-xs text-[var(--fg-muted)] m-0">
            <span dir="rtl" lang="ar" className="font-arabic text-sm font-bold text-[var(--fg)]">
              {BANK.meta.sourceCredit}
            </span>
            {' · '}
            {BANK.meta.institution}
            {' · '}
            {BANK.meta.totalItems.toLocaleString()} pure Genital System items
          </p>
        </div>
      </footer>

      {/* Mobile bottom tab bar (functional layer, hidden inside focused runners) */}
      {!hideBottomBar && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 inset-x-0 z-40 border-t chrome-glass lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="grid grid-cols-5 h-16 max-w-xl mx-auto">
            {(
              [
                { label: 'Home', icon: Home, route: '#/', active: route.page === 'home' || route.page === 'subject' },
                { label: 'Cases', icon: Stethoscope, route: '#/cases', active: route.page === 'cases' },
                { label: 'Mocks', icon: ClipboardCheck, route: '#/mocks', active: route.page === 'mocks' },
                { label: 'Cram', icon: BookOpen, route: '#/cram', active: route.page === 'cram' },
                { label: 'Recall', icon: FileText, route: '#/recall', active: route.page === 'recall' },
              ] as const
            ).map(({ label, icon: Icon, route: target, active }) => (
              <a
                key={label}
                href={target}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(target);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold no-underline transition min-h-[44px] ${
                  active ? 'text-[var(--brand-text)]' : 'text-[var(--fg-muted)]'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? 'bg-[var(--brand-soft)]' : ''
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                </span>
                <span>{label}</span>
              </a>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
