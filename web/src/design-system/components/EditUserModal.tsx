import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../../services/api';
import type { UserRole, UserSummary } from '../../types';
import { Modal } from './Modal';
import { Button } from './Button';
import { FormField, inputBaseClass } from './FormField';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from '../../context/ToastContext';

interface EditUserModalProps {
  user: UserSummary | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  user,
  onClose,
  onSaved,
}) => {
  const { notify } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Staff');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setEmail(user.email);
    setRole(user.role);
    setPhone(user.phone ?? '');
    setDepartment(user.department ?? '');
    setIsActive(user.isActive);
    setNewPassword('');
    setShowPassword(false);
    setError('');
    setConfirmOpen(false);
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.trim() && newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    try {
      await api.updateUser(user.id, {
        fullName: fullName.trim(),
        email: email.trim(),
        role,
        phone: phone.trim() || null,
        department: department.trim() || null,
        isActive,
        newPassword: newPassword.trim() || undefined,
      });
      setConfirmOpen(false);
      notify(`Updated account for ${fullName.trim()}.`, 'success');
      onClose();
      await onSaved();
    } catch (err) {
      setConfirmOpen(false);
      setError(err instanceof Error ? err.message : 'Unable to update user.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={Boolean(user)}
        title={user ? `Edit user — ${user.fullName}` : 'Edit user'}
        subtitle="Update account profile, assigned role, or reset credentials."
        onClose={onClose}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger/25 bg-status-dangerBg px-3 py-2 text-xs text-status-danger"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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

            <FormField label="Email address" required>
              {(id) => (
                <input
                  id={id}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputBaseClass}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Workspace role" required>
              {(id) => (
                <select
                  id={id}
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className={inputBaseClass}
                >
                  <option value="Client">Client</option>
                  <option value="Staff">Staff</option>
                  <option value="Admin">Admin</option>
                  <option value="SuperAdmin">SuperAdmin</option>
                </select>
              )}
            </FormField>

            <FormField label="Account status">
              {(id) => (
                <select
                  id={id}
                  value={isActive ? 'active' : 'suspended'}
                  onChange={(e) => setIsActive(e.target.value === 'active')}
                  className={inputBaseClass}
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Phone number">
              {(id) => (
                <input
                  id={id}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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

          <FormField
            label="Reset password"
            hint="Leave blank to keep the existing password (minimum 6 characters)."
          >
            {(id) => (
              <div className="relative">
                <input
                  id={id}
                  type={showPassword ? 'text' : 'password'}
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className={`${inputBaseClass} pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            )}
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm user update"
        description={`Save changes to ${fullName} (${email}) with role ${role}?`}
        confirmLabel="Save changes"
        busy={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSave}
      />
    </>
  );
};

