import type React from 'react';
import { PortalShell, type PortalShellProps } from './PortalShell';

/**
 * Pluggable Layout Registry
 * ---------------------------------------------------------------------------
 * To import and adopt a new external design/shell later during development,
 * add your new layout component here and change the active key per role or
 * globally—all dashboard data fetching and business logic stay untouched.
 */
export type LayoutKey = 'doublev-portal';

export const layoutRegistry: Record<LayoutKey, React.FC<PortalShellProps>> = {
  'doublev-portal': PortalShell,
};

export function resolveLayout(key: LayoutKey = 'doublev-portal'): React.FC<PortalShellProps> {
  return layoutRegistry[key] ?? PortalShell;
}
