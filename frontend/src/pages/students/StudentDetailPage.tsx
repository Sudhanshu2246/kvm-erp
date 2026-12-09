import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiDownload, FiFileText, FiUser } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  fetchStudentDetailThunk,
  uploadStudentDocumentThunk,
} from '@/connection/thunks/studentThunks';
import { downloadReceiptPdfThunk } from '@/connection/thunks/feeThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { Avatar, Badge, Button, Input, Spinner, Tabs } from '@/components/ui';
import { FileUpload } from '@/components/form';
import { PageHeader } from '@/components/layout';
import { useAuth } from '@/hooks';
import { UserRole } from '@/types';
import { resolveMediaUrl } from '@/utils/constants';
import { formatCurrency, formatDate } from '@/utils/formatters';

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { hasRole } = useAuth();
  const canUploadDocs = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);
  const { selected, detailLoading } = useAppSelector((s) => s.student);
  const [tab, setTab] = useState('profile');
  const [docType, setDocType] = useState('Birth Certificate');
  const [docFile, setDocFile] = useState<File | null>(null);

  useEffect(() => {
    if (id) dispatch(fetchStudentDetailThunk(id));
  }, [id, dispatch]);

  const handleUploadDoc = async () => {
    if (!id || !docFile) return;
    const fd = new FormData();
    fd.append('type', docType);
    fd.append('file', docFile);
    const res = await dispatch(uploadStudentDocumentThunk({ studentId: id, formData: fd }));
    if (uploadStudentDocumentThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Document uploaded' }));
      setDocFile(null);
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Upload failed' }));
    }
  };

  if (detailLoading || !selected) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" className="text-primary-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={selected.name}
        subtitle={`Admission No: ${selected.admissionNo} • ${selected.class?.name} (${selected.section?.name})`}
        actions={
          <Button
            variant="outline"
            leftIcon={<FiArrowLeft />}
            onClick={() => navigate('/students')}
          >
            Back to Students
          </Button>
        }
      />

      <div className="flex flex-col gap-4 rounded-xl border border-border-soft bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar src={selected.photoUrl} name={selected.name} size="xl" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-lg font-bold text-text-main">
                {selected.name}
              </h2>
              <Badge variant={selected.status === 'ACTIVE' ? 'success' : 'neutral'}>
                {selected.status}
              </Badge>
            </div>
            <p className="text-sm text-text-muted">
              Father: {selected.fatherName} | Phone: {selected.guardianPhone}
            </p>
          </div>
        </div>
        {selected.feeSummary && (
          <div className="flex gap-6 text-sm">
            <div>
              <p className="text-xs text-text-muted">Total Billed</p>
              <p className="font-semibold">{formatCurrency(selected.feeSummary.totalBilled)}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Paid</p>
              <p className="font-semibold text-success-600">
                {formatCurrency(selected.feeSummary.totalPaid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Pending Due</p>
              <p className="font-semibold text-danger-600">
                {formatCurrency(selected.feeSummary.pendingDue)}
              </p>
            </div>
          </div>
        )}
      </div>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'profile', label: 'Profile', icon: <FiUser className="h-4 w-4" /> },
          { key: 'fees', label: 'Fees & Receipts', icon: <FiFileText className="h-4 w-4" /> },
          { key: 'documents', label: 'Documents', badge: selected.documents?.length ?? 0 },
        ]}
      />

      {tab === 'profile' && (
        <div className="grid gap-4 rounded-xl border border-border-soft bg-surface p-6 sm:grid-cols-2">
          <div>
            <p className="text-xs text-text-muted">Date of Birth</p>
            <p className="font-medium">{formatDate(selected.dob)}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Gender</p>
            <p className="font-medium">{selected.gender}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Father&apos;s Name</p>
            <p className="font-medium">{selected.fatherName}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Mother&apos;s Name</p>
            <p className="font-medium">{selected.motherName}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Admission Date</p>
            <p className="font-medium">{formatDate(selected.admissionDate)}</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Previous School</p>
            <p className="font-medium">{selected.previousSchool || '—'}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-text-muted">Address</p>
            <p className="font-medium">{selected.address}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-text-muted">Medical Notes</p>
            <p className="font-medium">{selected.medicalNotes || 'None'}</p>
          </div>
        </div>
      )}

      {tab === 'fees' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border-soft bg-surface p-5">
            <h3 className="mb-3 font-semibold text-text-main">Invoices</h3>
            {selected.feeInvoices?.length ? (
              <div className="divide-y divide-border-soft">
                {selected.feeInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium">{inv.periodLabel}</p>
                      <p className="text-xs text-text-muted">
                        Due {formatDate(inv.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span>Total: {formatCurrency(inv.totalAmount)}</span>
                      <span className="text-success-600">
                        Paid: {formatCurrency(inv.paidAmount)}
                      </span>
                      <Badge
                        variant={
                          inv.status === 'PAID'
                            ? 'success'
                            : inv.status === 'OVERDUE'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {inv.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-muted">No invoices generated yet.</p>
            )}
          </div>

          <div className="rounded-xl border border-border-soft bg-surface p-5">
            <h3 className="mb-3 font-semibold text-text-main">Payment Receipts</h3>
            {selected.feePayments?.length ? (
              <div className="divide-y divide-border-soft">
                {selected.feePayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium">{pay.receiptNo}</p>
                      <p className="text-xs text-text-muted">
                        {formatDate(pay.paidOn)} • {pay.mode}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">
                        {formatCurrency(pay.amount)}
                      </span>
                      {pay.isCancelled && <Badge variant="danger">Cancelled</Badge>}
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<FiDownload />}
                        onClick={() =>
                          dispatch(
                            downloadReceiptPdfThunk({
                              id: pay.id,
                              receiptNo: pay.receiptNo,
                            })
                          )
                        }
                      >
                        Receipt PDF
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-muted">No payments recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="space-y-4 rounded-xl border border-border-soft bg-surface p-6">
          {canUploadDocs && (
            <div className="flex flex-wrap items-end gap-3 border-b border-border-soft pb-4">
              <div className="w-56">
                <label className="mb-1 block text-xs font-medium text-text-muted">
                  Document Type
                </label>
                <Input
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                />
              </div>
              <FileUpload
                accept=".pdf,.doc,.docx,image/jpeg,image/png"
                maxSizeMB={5}
                label="Choose Document"
                onFileSelect={setDocFile}
              />
              <Button disabled={!docFile} onClick={handleUploadDoc}>
                Upload
              </Button>
            </div>
          )}
          {selected.documents?.length ? (
            <ul className="divide-y divide-border-soft">
              {selected.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium">{doc.type}</p>
                    <p className="text-xs text-text-muted">{doc.fileName}</p>
                  </div>
                  <a
                    href={resolveMediaUrl(doc.fileUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary-700 hover:underline text-xs font-medium"
                  >
                    Download
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-muted">No documents uploaded.</p>
          )}
        </div>
      )}
    </div>
  );
}
