import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser, ClientSummary } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Button } from '../../design-system/components/Button';
import { Modal } from '../../design-system/components/Modal';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatComplianceRate } from '../../utils/format';

interface ClientsDirectoryViewProps {
  user: AuthUser;
  searchQuery: string;
  onDataChanged?: () => void;
}

export const ClientsDirectoryView: React.FC<ClientsDirectoryViewProps> = ({
  user,
  searchQuery,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState<ClientSummary | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [rdoCode, setRdoCode] = useState('');
  const [industry, setIndustry] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [taxClassification, setTaxClassification] = useState('VAT Registered');
  const [complianceRate, setComplianceRate] = useState('100');
  const [status, setStatus] = useState('Active');
  const [editError, setEditError] = useState('');
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<ClientSummary | null>(null);
  const [archiving, setArchiving] = useState(false);

  const isSuperAdmin = user.role === 'SuperAdmin';
  const canArchive = user.role === 'Admin' || user.role === 'SuperAdmin';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getClients();
      setClients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load client organizations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (c: ClientSummary) => {
    setEditing(c);
    setCompanyName(c.companyName);
    setTinNumber(c.tinNumber);
    setRdoCode(c.rdoCode);
    setIndustry(c.industry ?? '');
    setBusinessAddress(c.businessAddress ?? '');
    setContactPerson(c.contactPerson ?? '');
    setContactEmail(c.contactEmail ?? '');
    setContactPhone(c.contactPhone ?? '');
    setTaxClassification(c.taxClassification);
    setComplianceRate(String(c.complianceRate));
    setStatus(c.status);
    setEditError('');
  };

  const handleConfirmSave = async () => {
    if (!editing) return;
    setSaving(true);
    setEditError('');
    try {
      await api.updateClient(editing.id, {
        companyName: companyName.trim(),
        tinNumber: tinNumber.trim(),
        rdoCode: rdoCode.trim(),
        industry: industry.trim() || null,
        businessAddress: businessAddress.trim() || null,
        contactPerson: contactPerson.trim() || null,
        contactEmail: contactEmail.trim() || null,
        contactPhone: contactPhone.trim() || null,
        taxClassification,
        assignedStaffId: editing.assignedStaffId,
        assignedAdminId: editing.assignedAdminId,
        complianceRate: Math.min(100, Math.max(0, Number(complianceRate) || 0)),
        status,
      });
      setConfirmSaveOpen(false);
      setEditing(null);
      await load();
      onDataChanged?.();
      notify(`Updated client record for ${companyName.trim()}.`, 'success');
    } catch (err) {
      setConfirmSaveOpen(false);
      setEditError(err instanceof Error ? err.message : 'Unable to save client changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmArchive = async (reason?: string) => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await api.archiveItem({
        entityType: 'Client',
        entityId: archiveTarget.id,
        reason: reason || 'Archived from client directory',
      });
      setArchiveTarget(null);
      await load();
      onDataChanged?.();
      notify(`Archived ${archiveTarget.companyName}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to archive client.', 'error');
    } finally {
      setArchiving(false);
    }
  };

  if (loading && !clients.length) return <LoadingState label="Loading client organizations…" />;
  if (error && !clients.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? clients.filter((c) =>
        `${c.companyName} ${c.tinNumber} ${c.rdoCode} ${c.industry ?? ''} ${c.contactPerson ?? ''}`
          .toLowerCase()
          .includes(q),
      )
    : clients;

  return (
    <>
      <SurfaceCard
        title={user.role === 'Client' ? 'Company taxpayer profile' : 'Client organizations'}
        subtitle={
          user.role === 'Client'
            ? 'Registered BIR taxpayer details maintained by Double V Business Support Services.'
            : 'BIR registration details, compliance standing, and officer assignments.'
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No client organizations found"
            description="No registered client profiles match the current filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-surface-border bg-surface-card p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-ink-primary truncate">
                      {c.companyName}
                    </h3>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {c.industry || 'Corporate'} · {c.taxClassification}
                    </p>
                  </div>
                  <StatusBadge label={c.status} />
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs border-t border-surface-border pt-3.5">
                  <div>
                    <dt className="text-ink-muted">TIN</dt>
                    <dd className="font-mono text-ink-primary mt-0.5 dv-num">{c.tinNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">BIR RDO</dt>
                    <dd className="text-ink-primary mt-0.5">{c.rdoCode}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Compliance officer</dt>
                    <dd className="text-ink-primary mt-0.5">
                      {c.assignedStaffName || 'Unassigned'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Compliance rate</dt>
                    <dd className="font-mono font-medium text-ink-primary mt-0.5 dv-num">
                      {formatComplianceRate(c.complianceRate)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-ink-muted">Primary contact</dt>
                    <dd className="text-ink-primary mt-0.5">
                      {c.contactPerson || '—'}
                      {c.contactEmail ? ` · ${c.contactEmail}` : ''}
                      {c.contactPhone ? ` · ${c.contactPhone}` : ''}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-ink-muted">Registered address</dt>
                    <dd className="text-ink-secondary mt-0.5">{c.businessAddress || '—'}</dd>
                  </div>
                </dl>

                {(isSuperAdmin || canArchive) && (
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                    {isSuperAdmin && (
                      <Button size="sm" variant="secondary" onClick={() => openEdit(c)}>
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Edit profile
                      </Button>
                    )}
                    {canArchive && (
                      <Button size="sm" variant="ghost" onClick={() => setArchiveTarget(c)}>
                        <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Archive
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Edit Client Modal */}
      <Modal
        open={Boolean(editing)}
        title={editing ? `Edit client — ${editing.companyName}` : 'Edit client'}
        subtitle="Update corporate registration, BIR classification, and primary contact information."
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmSaveOpen(true);
          }}
          className="space-y-4"
        >
          {editError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger/25 bg-status-dangerBg px-3 py-2 text-xs text-status-danger"
            >
              {editError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Company name" required>
              {(id) => (
                <input
                  id={id}
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
            <FormField label="TIN number" required>
              {(id) => (
                <input
                  id={id}
                  required
                  value={tinNumber}
                  onChange={(e) => setTinNumber(e.target.value)}
                  className={`${inputBaseClass} font-mono`}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="BIR RDO code" required>
              {(id) => (
                <input
                  id={id}
                  required
                  value={rdoCode}
                  onChange={(e) => setRdoCode(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
            <FormField label="Industry">
              {(id) => (
                <input
                  id={id}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <FormField label="Tax classification" required>
              {(id) => (
                <select
                  id={id}
                  value={taxClassification}
                  onChange={(e) => setTaxClassification(e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="VAT Registered">VAT Registered</option>
                  <option value="Non-VAT">Non-VAT</option>
                  <option value="Large Taxpayer">Large Taxpayer</option>
                </select>
              )}
            </FormField>

            <FormField label="Status" required>
              {(id) => (
                <select
                  id={id}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="Active">Active</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="Inactive">Inactive</option>
                </select>
              )}
            </FormField>

            <FormField label="Compliance rate (%)">
              {(id) => (
                <input
                  id={id}
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={complianceRate}
                  onChange={(e) => setComplianceRate(e.target.value)}
                  className={`${inputBaseClass} font-mono dv-num`}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <FormField label="Contact person">
              {(id) => (
                <input
                  id={id}
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
            <FormField label="Contact email">
              {(id) => (
                <input
                  id={id}
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
            <FormField label="Contact phone">
              {(id) => (
                <input
                  id={id}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          <FormField label="Business address">
            {(id) => (
              <input
                id={id}
                value={businessAddress}
                onChange={(e) => setBusinessAddress(e.target.value)}
                className={inputBaseClass}
              />
            )}
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmSaveOpen}
        title="Confirm client profile update"
        description={`Save changes to ${companyName} (TIN ${tinNumber})?`}
        confirmLabel="Save changes"
        busy={saving}
        onCancel={() => setConfirmSaveOpen(false)}
        onConfirm={handleConfirmSave}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive client organization"
        description={
          archiveTarget
            ? `Move ${archiveTarget.companyName} to Archive & Recovery? It can be restored anytime.`
            : ''
        }
        confirmLabel="Archive client"
        variant="danger"
        requireReason
        busy={archiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </>
  );
};

