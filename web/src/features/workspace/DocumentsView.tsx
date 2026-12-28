import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Upload } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser, ClientDocument } from '../../types';
import { SurfaceCard } from '../../design-system/components/SurfaceCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { Button } from '../../design-system/components/Button';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';
import { ConfirmDialog } from '../../design-system/components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../../design-system/components/DataState';
import { useToast } from '../../context/ToastContext';
import { formatDateShort, formatFileSize } from '../../utils/format';

interface DocumentsViewProps {
  user: AuthUser;
  searchQuery: string;
  onDataChanged?: () => void;
}

const DOC_CATEGORIES = [
  'VAT Reconciliation',
  'Sales & Purchases Listing',
  'BIR 2307 Certificates',
  'Payroll & Alphalist',
  'Audited Financial Statements',
];

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  user,
  searchQuery,
  onDataChanged,
}) => {
  const { notify } = useToast();
  const [docs, setDocs] = useState<ClientDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [fileName, setFileName] = useState('');
  const [category, setCategory] = useState(DOC_CATEGORIES[0]);
  const [fileSize, setFileSize] = useState(184320);
  const [mimeType, setMimeType] = useState('application/pdf');
  const [uploading, setUploading] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<ClientDocument | null>(null);
  const [archiving, setArchiving] = useState(false);

  const canArchive = user.role !== 'Client';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getDocuments();
      setDocs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileSize(Math.max(1, file.size));
    setMimeType(file.type || 'application/octet-stream');
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) return;
    setUploading(true);
    try {
      await api.uploadDocumentRecord({
        fileName: fileName.trim(),
        category,
        fileSizeBytes: fileSize,
        mimeType,
      });
      setFileName('');
      await load();
      onDataChanged?.();
      notify('Document uploaded for compliance verification.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleVerify = async (docId: number, status: string) => {
    try {
      await api.updateDocumentStatus(docId, status);
      await load();
      onDataChanged?.();
      notify(`Document marked as ${status}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update document status.', 'error');
    }
  };

  const handleConfirmArchive = async (reason?: string) => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await api.archiveItem({
        entityType: 'ClientDocument',
        entityId: archiveTarget.id,
        reason: reason || 'Archived from document vault',
      });
      setArchiveTarget(null);
      await load();
      onDataChanged?.();
      notify(`Archived ${archiveTarget.fileName}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to archive document.', 'error');
    } finally {
      setArchiving(false);
    }
  };

  if (loading && !docs.length) return <LoadingState label="Loading document vault…" />;
  if (error && !docs.length) return <ErrorState message={error} onRetry={load} />;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? docs.filter((d) =>
        `${d.fileName} ${d.companyName} ${d.category} ${d.status} ${d.uploadedByName ?? ''}`
          .toLowerCase()
          .includes(q),
      )
    : docs;

  return (
    <div className="space-y-5">
      {user.role === 'Client' && (
        <SurfaceCard
          title="Submit supporting document"
          subtitle="Upload BIR schedules, Form 2307 certificates, or financial statements."
        >
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-4">
              <FormField label="Choose file">
                {(id) => (
                  <input
                    id={id}
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.png,.jpg,.jpeg,.zip"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-ink-secondary file:mr-2.5 file:h-9 file:px-3 file:rounded-lg file:border file:border-surface-border file:bg-surface-raised file:text-xs file:font-medium file:text-ink-primary"
                  />
                )}
              </FormField>
            </div>
            <div className="md:col-span-3">
              <FormField label="File name" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="Q3_VAT_Schedule.xlsx"
                    className={inputBaseClass}
                  />
                )}
              </FormField>
            </div>
            <div className="md:col-span-3">
              <FormField label="Category" required>
                {(id) => (
                  <select
                    id={id}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputBaseClass}
                  >
                    {DOC_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" variant="primary" disabled={uploading} className="w-full">
                <Upload className="w-4 h-4" strokeWidth={1.5} />
                {uploading ? 'Sending…' : 'Submit'}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      )}

      <SurfaceCard
        title="Compliance document vault"
        subtitle="Supporting schedules, certificates, and filings uploaded by clients."
        bodyClassName="p-0"
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No documents found"
            description="Uploaded compliance documents will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border text-xs font-medium text-ink-muted">
                  <th className="py-3 px-5 font-medium">File name</th>
                  {user.role !== 'Client' && <th className="py-3 px-4 font-medium">Client</th>}
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium text-right">Size</th>
                  <th className="py-3 px-4 font-medium">Uploaded</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  {canArchive && <th className="py-3 px-5 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-raised/60 transition-colors">
                    <td className="py-3 px-5 font-medium text-ink-primary">{d.fileName}</td>
                    {user.role !== 'Client' && (
                      <td className="py-3 px-4 text-ink-secondary">{d.companyName}</td>
                    )}
                    <td className="py-3 px-4 text-ink-secondary">{d.category}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-ink-muted dv-num whitespace-nowrap">
                      {formatFileSize(d.fileSizeBytes)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-ink-secondary dv-num whitespace-nowrap">
                      {formatDateShort(d.uploadedAt)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={d.status} />
                    </td>
                    {canArchive && (
                      <td className="py-3 px-5 text-right whitespace-nowrap space-x-1">
                        {d.status === 'Submitted' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleVerify(d.id, 'Verified')}
                          >
                            Verify
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setArchiveTarget(d)}
                        >
                          <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Archive
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive client document"
        description={
          archiveTarget
            ? `Move "${archiveTarget.fileName}" to Archive & Recovery?`
            : ''
        }
        confirmLabel="Archive document"
        variant="danger"
        requireReason
        busy={archiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </div>
  );
};

