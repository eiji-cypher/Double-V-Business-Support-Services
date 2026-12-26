import React, { useEffect, useState } from 'react';
import { Clock, Save, Settings, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { MySettingsData } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { formatDateShort } from '../../utils/format';

interface AccountSettingsViewProps {
  onDataChanged?: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  fullName: 'Full Name',
  phone: 'Phone Number',
  department: 'Department',
  companyName: 'Company Name',
  rdoCode: 'BIR RDO Code',
  industry: 'Industry',
  businessAddress: 'Business Address',
  contactPerson: 'Contact Person',
  contactPhone: 'Contact Phone',
};

export const AccountSettingsView: React.FC<AccountSettingsViewProps> = ({ onDataChanged }) => {
  const { refreshUser } = useAuth();
  const [data, setData] = useState<MySettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'green' | 'amber' | 'red'; text: string } | null>(
    null,
  );

  // Editable form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [rdoCode, setRdoCode] = useState('');
  const [industry, setIndustry] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getMySettings();
      setData(res);
      setFullName(res.user.fullName);
      setPhone(res.user.phone || '');
      setDepartment(res.user.department || '');
      if (res.client) {
        setCompanyName(res.client.companyName);
        setRdoCode(res.client.rdoCode);
        setIndustry(res.client.industry || '');
        setBusinessAddress(res.client.businessAddress || '');
        setContactPerson(res.client.contactPerson || '');
        setContactPhone(res.client.contactPhone || '');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleConfirmSave = async () => {
    setSaving(true);
    setBanner(null);
    try {
      const result = await api.updateMyProfile({
        fullName,
        phone: phone || null,
        department: department || null,
        companyName: data?.client ? companyName : undefined,
        rdoCode: data?.client ? rdoCode : undefined,
        industry: data?.client ? industry : undefined,
        businessAddress: data?.client ? businessAddress : undefined,
        contactPerson: data?.client ? contactPerson : undefined,
        contactPhone: data?.client ? contactPhone : undefined,
      });

      setConfirmOpen(false);
      setBanner({
        tone: result.appliedImmediately ? 'green' : 'amber',
        text: result.statusMessage,
      });
      await load();
      await refreshUser();
      onDataChanged?.();
    } catch (err) {
      setConfirmOpen(false);
      setBanner({
        tone: 'red',
        text: err instanceof Error ? err.message : 'Unable to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) {
    return <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      {/* Header notice explaining approval workflow */}
      {data.requiresAdminApproval ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong className="font-bold">Admin Approval Required:</strong> Because your account is
            a <strong>{data.user.role}</strong> workspace, any edits you make to your details will
            be sent to an <strong>Admin</strong> for verification and approval before becoming live.
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-900 leading-relaxed">
            <strong className="font-bold">{data.user.role} Direct Edit Access:</strong> Updates to
            your account settings apply immediately after confirmation and are recorded in Security
            Audit Logs.
          </div>
        </div>
      )}

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            banner.tone === 'green'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : banner.tone === 'amber'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {banner.text}
        </div>
      )}

      <SurfaceCard
        title="Account Settings & Profile Details"
        subtitle={`${data.user.email} · Role: ${data.user.role}`}
        icon={<Settings className="w-5 h-5" />}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmOpen(true);
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+63 917 555 0000"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          {data.client && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Client Organization &amp; BIR Details</h3>
                <p className="text-xs text-slate-500">
                  TIN ({data.client.tinNumber}) can only be modified by a SuperAdmin.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    BIR RDO Code
                  </label>
                  <input
                    type="text"
                    required
                    value={rdoCode}
                    onChange={(e) => setRdoCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Contact Phone
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Registered Business Address
                  </label>
                  <input
                    type="text"
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1c355e] hover:bg-[#14294d] text-white text-xs font-bold shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              {data.requiresAdminApproval ? 'Submit Changes for Admin Approval' : 'Save Settings'}
            </button>
          </div>
        </form>
      </SurfaceCard>

      {/* Change Request History for Clients & Staff */}
      {data.myChangeRequests.length > 0 && (
        <SurfaceCard
          title="My Submitted Profile Change Requests"
          subtitle="Track approval status from Double V Admin Operations"
          icon={<Clock className="w-5 h-5" />}
          bodyClassName="p-0"
        >
          <div className="divide-y divide-slate-100">
            {data.myChangeRequests.map((req) => (
              <div key={req.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-800">
                    Request #{req.id} · Submitted {formatDateShort(req.createdAt)}
                  </div>
                  <StatusBadge
                    label={req.status}
                    tone={
                      req.status === 'Approved'
                        ? 'green'
                        : req.status === 'Rejected'
                          ? 'red'
                          : 'amber'
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {Object.keys(req.proposedValues).map((key) => {
                    const before = req.currentValues[key] || '—';
                    const after = req.proposedValues[key] || '—';
                    if (before === after) return null;
                    return (
                      <div
                        key={key}
                        className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2"
                      >
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {FIELD_LABELS[key] || key}
                        </div>
                        <div className="text-slate-500 line-through text-[11px]">{before}</div>
                        <div className="font-semibold text-[#1c355e]">{after}</div>
                      </div>
                    );
                  })}
                </div>
                {req.reviewNotes && (
                  <p className="text-xs text-slate-600">
                    <strong>Admin Note ({req.reviewerName}):</strong> {req.reviewNotes}
                  </p>
                )}
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}

      <ConfirmDialog
        open={confirmOpen}
        tone={data.requiresAdminApproval ? 'warning' : 'primary'}
        title={
          data.requiresAdminApproval
            ? 'Submit Profile Changes for Approval?'
            : 'Are you sure you want to save these settings?'
        }
        message={
          data.requiresAdminApproval
            ? 'Your proposed changes will be locked in the Admin Approval Queue until reviewed. Your current profile stays active until approved.'
            : 'Please double-check your updated contact and profile details before saving.'
        }
        confirmLabel={data.requiresAdminApproval ? 'Yes, Submit for Approval' : 'Yes, Save Changes'}
        busy={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
