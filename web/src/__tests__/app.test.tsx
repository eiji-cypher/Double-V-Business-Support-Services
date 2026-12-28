import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  formatComplianceRate,
  formatFileSize,
  formatPeso,
  getRelativeDueBadge,
} from '../utils/format';
import { inferStatusTone, StatusBadge } from '../design-system/components/StatusBadge';
import { KpiCard } from '../design-system/components/KpiCard';
import { Modal } from '../design-system/components/Modal';
import { FormField } from '../design-system/components/FormField';
import { api, setStoredToken, setUnauthorizedHandler } from '../services/api';

describe('format utilities', () => {
  it('formats PHP currency and uniform compliance rates', () => {
    expect(formatPeso(452100)).toContain('452,100.00');
    expect(formatComplianceRate(92)).toBe('92.0%');
    expect(formatComplianceRate(88.5)).toBe('88.5%');
  });

  it('formats file sizes across B, KB, and MB', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('computes dynamic relative due badges against supplied reference date', () => {
    const ref = new Date('2026-07-18T12:00:00Z');
    expect(getRelativeDueBadge('2026-07-15', ref)).toEqual({ label: '3d overdue', tone: 'red' });
    expect(getRelativeDueBadge('2026-07-18', ref)).toEqual({ label: 'Due today', tone: 'red' });
    expect(getRelativeDueBadge('2026-07-19', ref)).toEqual({ label: 'Due tomorrow', tone: 'amber' });
    expect(getRelativeDueBadge('2026-07-25', ref)).toEqual({ label: 'Due in 7 days', tone: 'amber' });
    expect(getRelativeDueBadge('2026-08-10', ref)).toEqual({ label: 'Due in 23 days', tone: 'slate' });
  });
});

describe('design system components (WCAG & semantics)', () => {
  it('maps all domain statuses to consistent tones', () => {
    expect(inferStatusTone('Filed')).toBe('green');
    expect(inferStatusTone('Approved')).toBe('green');
    expect(inferStatusTone('Overdue')).toBe('red');
    expect(inferStatusTone('Rejected')).toBe('red');
    expect(inferStatusTone('In Review')).toBe('amber');
    expect(inferStatusTone('Pending')).toBe('amber');
    expect(inferStatusTone('Scheduled')).toBe('blue');
    expect(inferStatusTone('Open')).toBe('blue');
  });

  it('renders StatusBadge text cleanly', () => {
    render(<StatusBadge label="Action Required" />);
    expect(screen.getByText('Action Required')).toBeInTheDocument();
  });

  it('renders interactive KpiCard as a real keyboard-accessible button', () => {
    const onClick = vi.fn();
    render(<KpiCard value="92.0%" label="Compliance rate" onClick={onClick} />);
    const btn = screen.getByRole('button', { name: /compliance rate/i });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders Modal with dialog role and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <Modal open title="Confirm filing" onClose={onClose}>
        <p>Modal content</p>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Confirm filing' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('links FormField label to its control via htmlFor', () => {
    render(
      <FormField label="TIN number" required>
        {(id) => <input id={id} defaultValue="008-452-190-000" />}
      </FormField>,
    );
    const input = screen.getByLabelText(/tin number/i);
    expect(input).toHaveValue('008-452-190-000');
  });
});

describe('api client 401 handling', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('clears stored token and triggers unauthorized handler on 401', async () => {
    setStoredToken('expired-jwt');
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(api.me()).rejects.toThrow(/unauthorized/i);
    expect(localStorage.getItem('dv_auth_token')).toBeNull();
    expect(onUnauth).toHaveBeenCalledTimes(1);
    setUnauthorizedHandler(null);
  });
});

