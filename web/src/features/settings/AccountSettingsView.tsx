import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { MySettingsData } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { Button } from '../../design-system/components/Button';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';
import { ProfileDiffGrid } from '../../design-system/components/ProfileDiffGrid';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { formatDateShort } from '../../utils/format';

interface AccountSettingsViewProps {
  onDataChanged?: () => void;
}

export const AccountSettingsView: React.FC<AccountSettingsViewProps> = ({ onDataChanged }) => {
  const { refreshUser } = useAuth();
  const { notify } = useToast();
  const [data, setData] = useState<MySettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [rdoCode, setRdoCode] = useState('');
  const [industry, setIndustry] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.getMySettings();
      setData(res);
      setFullName(res.user.fullName);
      setPhone(res.user.phone ?? '');
      setDepartment(res.user.department ?? '');
      if (res.client) {
        setCompanyName(res.client.companyName);
        setRdoCode(res.client.rdoCode);
        setIndustry(res.client.industry ?? '');
        setBusinessAddress(res.client.businessAddress ?? '');
        setContactPerson(res.client.contactPerson ?? '');
        setContactPhone(res.client.contactPhone ?? '');
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load account settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      const result = await api.updateMyProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        department: department.trim() || null,
        companyName: data?.client ? companyName.trim() : null,
        rdoCode: data?.client ? rdoCode.trim() : null,
        industry: data?.client ? industry.trim() || null : null,
        businessAddress: data?.client ? businessAddress.trim() || null : null,
        contactPerson: data?.client ? contactPerson.trim() || null : null,
        contactPhone: data?.client ? contactPhone.trim() || null : null,
      });
      setConfirmOpen(false);
      await load();
      if (result.appliedImmediately) {
        await refreshUser();
      }
      onDataChanged?.();
      notify(result.statusMessage, 'success');
    } catch (err) {
      setConfirmOpen(false);
      notify(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading account settings…" />;
  if (loadError && !data) return <ErrorState message={loadError} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-surface-border bg-surface-card px-5 py-4 text-sm text-ink-secondary">
        {data.requiresAdminApproval ? (
          <span>
            Profile changes submitted by <strong className="font-medium text-ink-primary">{data.user.role}</strong> accounts require Admin review before taking effect.
          </span>
        ) : (
          <span>
            Updates saved by <strong className="font-medium text-ink-primary">{data.user.role}</strong> accounts apply immediately and are logged in the security audit trail.
          </span>
        )}
      </div>

      <SurfaceCard
        title="Account & profile details"
        subtitle={`Signed in as ${data.user.email} · ${data.user.role}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmOpen(true);
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Full name" required>
              {(id) => (
                <input
                  id={id}
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>

            <FormField label="Phone number">
              {(id) => (
                <input
                  id={id}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+63 917 000 0000"
                  className={inputBaseClass}
                />
              )}
            </FormField>

            <FormField label="Department">
              {(id) => (
                <input
                  id={id}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          {data.client && (
            <div className="pt-5 border-t border-surface-border space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-ink-primary">
                  Corporate & BIR taxpayer details
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Registered TIN <span className="font-mono dv-num">{data.client.tinNumber}</span> (contact SuperAdmin for TIN corrections).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

                <FormField label="Primary contact">
                  {(id) => (
                    <input
                      id={id}
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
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
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button variant="primary" type="submit">
              {data.requiresAdminApproval ? 'Submit for Admin approval' : 'Save changes'}
            </Button>
          </div>
        </form>
      </SurfaceCard>

      {data.requiresAdminApproval && (
        <SurfaceCard
          title="Profile change history"
          subtitle="Track approval status for your submitted profile updates."
          bodyClassName="p-0"
        >
          {data.myChangeRequests.length === 0 ? (
            <EmptyState
              title="No change requests submitted"
              description="Submitted profile updates and administrator review notes will appear here."
            />
          ) : (
            <div className="divide-y divide-surface-border">
              {data.myChangeRequests.map((req) => (
                <div key={req.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-ink-primary">
                      Request <span className="font-mono dv-num">#{req.id}</span>
                      <span className="text-xs font-normal text-ink-muted ml-2">
                        Submitted {formatDateShort(req.createdAt)}
                      </span>
                    </div>
                    <StatusBadge label={req.status} />
                  </div>

                  <ProfileDiffGrid
                    currentValues={req.currentValues}
                    proposedValues={req.proposedValues}
                  />

                  {req.reviewNotes && (
                    <div className="text-xs text-ink-secondary bg-surface-raised rounded-lg px-3 py-2">
                      Reviewer note ({req.reviewerName || 'Admin'}): {req.reviewNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={data.requiresAdminApproval ? 'Submit profile change request' : 'Confirm profile update'}
        description={
          data.requiresAdminApproval
            ? 'Double-check your edited details before sending them to Admin Operations for approval.'
            : 'Apply these account profile changes immediately?'
        }
        confirmLabel={data.requiresAdminApproval ? 'Submit for approval' : 'Save changes'}
        busy={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSave}
      />
    </div>
  );
};
