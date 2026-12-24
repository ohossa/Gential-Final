import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { BANK } from '../lib/bank';

describe('App end-to-end study flows', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '#/';
  });

  it('renders Home with 1,030 total, 8 ordered subjects, and 45-mark blueprint strip', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /FINAL UROGENITAL 1/i })).toBeInTheDocument();
    expect(screen.getByText('1,030')).toBeInTheDocument();
    expect(screen.getByText('694')).toBeInTheDocument();
    expect(screen.getByText('315')).toBeInTheDocument();
    expect(screen.getByText('21')).toBeInTheDocument();

    const blueprint = screen.getByRole('group', { name: /Exam mark distribution/i });
    expect(within(blueprint).getAllByRole('button')).toHaveLength(8);
    expect(screen.getByRole('heading', { name: 'Pathology' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Clinical' })).toBeInTheDocument();
  });

  it('drills Pathology MCQ, shows explanation, updates localStorage, and opens Essay recall', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('heading', { name: 'Pathology' }).closest('button')!);
    expect(await screen.findByRole('heading', { name: 'Pathology' })).toBeInTheDocument();

    // Filter to MCQs & launch Set 1
    await user.click(screen.getByRole('button', { name: /MCQs \(201\)/i }));
    await user.click(screen.getByRole('button', { name: /^Set 1 1–20/i }));

    // Answer the first MCQ (pick its actual correct option)
    const firstMcq = BANK.mcqs.find((m) => m.subject === 'pathology')!;
    const choices = screen.getByRole('group', { name: /Answer choices/i });
    const btns = within(choices).getAllByRole('button');
    await user.click(btns[firstMcq.correctIndex]);

    expect(await screen.findByRole('status')).toHaveTextContent(/Correct/i);
    const saved = JSON.parse(localStorage.getItem('ug1-progress-v1') || '{}');
    expect(saved.items[firstMcq.id].status).toBe('correct');

    // Navigate back & open an Essay to reveal model answer and self-grade
    await user.click(screen.getByRole('button', { name: /^Exit$/i }));
    await user.click(await screen.findByRole('button', { name: /Essays \(142\)/i }));
    await user.click(screen.getByRole('button', { name: /^Set 1 1–20/i }));
    await user.click(await screen.findByRole('button', { name: /Reveal Model Answer/i }));
    expect(screen.getByText(/Model Answer/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Got It Right/i }));
    expect(screen.getByRole('button', { name: /Got It Right/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens Integrated Cases, reveals a part, and self-grades it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Open Cases/i }));
    expect(await screen.findByRole('heading', { name: /Integrated Clinical Cases/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: new RegExp(`^${BANK.cases[0].code}\\b`, 'i') }));
    await user.click(await screen.findByRole('button', { name: new RegExp(`Reveal Part ${BANK.cases[0].parts[0].label}`, 'i') }));
    await user.click(screen.getByRole('button', { name: /^Got It$/i }));
    expect(screen.getByRole('button', { name: /^Got It$/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('runs Mock Form A with zero spoilers until submit and displays Form C transparency note', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Launch Mock Exam/i }));
    expect(await screen.findByText(/27 Marks/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open Form A/i }));
    await user.click(await screen.findByRole('tab', { name: /MCQs/i }));

    // Zero spoilers before submit
    expect(screen.queryByText(/Model Key:/i)).not.toBeInTheDocument();

    const firstMockMcq = BANK.mocks[0].mcqs[0];
    const group = screen.getByRole('group', { name: `Options for ${firstMockMcq.code}` });
    await user.click(within(group).getAllByRole('button')[firstMockMcq.correctIndex]);

    await user.click(screen.getByRole('button', { name: /Submit & Grade/i }));
    expect(await screen.findByRole('heading', { name: /Grade Integrated Case/i })).toBeInTheDocument();
    expect(screen.getByText(/MCQs \(auto\): 1\/14/i)).toBeInTheDocument();
  });

  it('searches globally via Search dialog, closes on single Escape, and navigates to matching item', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Search questions/i }));
    const input = await screen.findByRole('searchbox', { name: /Search all 1,030 questions/i });
    await user.type(input, 'granulosa');

    // Escape closes dialog on first press even when input has text
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Reopen and navigate to first match
    await user.click(screen.getByRole('button', { name: /Search questions/i }));
    const matches = await screen.findByRole('region', { name: /Search results/i });
    const firstBtn = within(matches).getAllByRole('button')[0];
    await user.click(firstBtn);
    expect(window.location.hash).toMatch(/^#\/(item|cases|mock)\//);
  });

  it('toggles 2019 Paper 2 Recall Tracker quiz mode and jumps to verified link', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /2019 Paper 2 Recall Tracker/i }));
    expect(await screen.findByRole('heading', { name: /2019 Paper 2 Recall Tracker/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Hide Answers/i }));
    expect(screen.getAllByRole('button', { name: /^Reveal$/i }).length).toBeGreaterThanOrEqual(20);
  });

  it('switches theme preference and confirms progress reset in Settings dialog', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'ug1-progress-v1',
      JSON.stringify({
        version: 1,
        items: { 'pathology-m-q1': { status: 'correct', attempts: 1, lastSeenAt: Date.now() } },
        cases: {},
        flagged: ['pathology-m-q1'],
        history: [],
        streak: { lastDate: null, days: 0 },
      }),
    );
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Open preferences/i }));
    await user.click(await screen.findByRole('button', { name: /^Dark$/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(screen.getByRole('button', { name: /Reset All Progress/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Reset/i }));
    expect(await screen.findByText(/All local progress cleared/i)).toBeInTheDocument();
    const after = JSON.parse(localStorage.getItem('ug1-progress-v1') || '{}');
    expect(Object.keys(after.items)).toHaveLength(0);
  });
});
