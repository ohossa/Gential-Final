export type AppRoute =
  | { page: 'home' }
  | { page: 'subject'; subjectId: string }
  | { page: 'cases'; caseId?: string }
  | { page: 'mocks' }
  | { page: 'mock'; form: 'A' | 'B' | 'C' }
  | { page: 'recall' }
  | { page: 'cram' }
  | { page: 'history' }
  | { page: 'study' }
  | { page: 'item'; itemId: string };

export function parseHash(hash: string): AppRoute {
  const clean = hash.replace(/^#/, '').replace(/^\/+/, '');
  if (!clean) return { page: 'home' };
  let parts: string[];
  try {
    parts = clean.split('/').map((p) => decodeURIComponent(p));
  } catch {
    return { page: 'home' };
  }
  const [head, arg] = parts;

  if (head === 'subject' && arg) return { page: 'subject', subjectId: arg };
  if (head === 'cases') return { page: 'cases', caseId: arg || undefined };
  if (head === 'mocks') return { page: 'mocks' };
  if (head === 'mock' && arg) {
    const f = arg.toUpperCase();
    if (f === 'A' || f === 'B' || f === 'C') return { page: 'mock', form: f };
    return { page: 'mocks' };
  }
  if (head === 'recall') return { page: 'recall' };
  if (head === 'cram') return { page: 'cram' };
  if (head === 'history') return { page: 'history' };
  if (head === 'study') return { page: 'study' };
  if (head === 'item' && arg) return { page: 'item', itemId: arg };
  return { page: 'home' };
}

export function navigate(hash: string): void {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}
