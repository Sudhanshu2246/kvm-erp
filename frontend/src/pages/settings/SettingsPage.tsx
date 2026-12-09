import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  fetchAuditLogsThunk,
  fetchSettingsThunk,
  updateSettingsThunk,
} from '@/connection/thunks/settingThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth, usePagination } from '@/hooks';
import { UserRole } from '@/types';
import { formatDateTime } from '@/utils/formatters';
import { Badge, Button, Input, Select, Tabs } from '@/components/ui';
import { FormField } from '@/components/form';
import { DataTable } from '@/components/table';
import { PageHeader } from '@/components/layout';

export function SettingsPage() {
  const dispatch = useAppDispatch();
  const { hasRole } = useAuth();
  const canEdit = hasRole(UserRole.SUPER_ADMIN);

  const { settings, auditLogs, auditMeta } = useAppSelector((s) => s.setting);
  const [tab, setTab] = useState('school');
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const form = draft ?? settings;
  const setForm = (next: Record<string, string>) => setDraft(next);
  const { page, setPage } = usePagination();

  useEffect(() => {
    dispatch(fetchSettingsThunk());
  }, [dispatch]);

  useEffect(() => {
    if (tab === 'audit') {
      dispatch(fetchAuditLogsThunk({ page }));
    }
  }, [tab, page, dispatch]);

  const handleSave = async () => {
    const res = await dispatch(updateSettingsThunk(form));
    if (updateSettingsThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Settings saved' }));
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Audit Log"
        subtitle={
          canEdit
            ? 'Configure Kamla Vidya Mandir preferences, receipt prefixes, late-fine rules, and audit history'
            : 'View school configuration and system audit trail (read-only for Manager)'
        }
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'school', label: 'School & Fee Rules' },
          { key: 'audit', label: 'Audit Logs' },
        ]}
      />

      {tab === 'school' && (
        <div className="rounded-xl border border-border-soft bg-surface p-6 space-y-4 max-w-3xl">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="School Name">
              <Input
                disabled={!canEdit}
                value={form.schoolName || ''}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              />
            </FormField>
            <FormField label="School Phone">
              <Input
                disabled={!canEdit}
                value={form.schoolPhone || ''}
                onChange={(e) => setForm({ ...form, schoolPhone: e.target.value })}
              />
            </FormField>
            <FormField label="School Address" className="sm:col-span-2">
              <Input
                disabled={!canEdit}
                value={form.schoolAddress || ''}
                onChange={(e) => setForm({ ...form, schoolAddress: e.target.value })}
              />
            </FormField>
            <FormField label="School Email">
              <Input
                disabled={!canEdit}
                value={form.schoolEmail || ''}
                onChange={(e) => setForm({ ...form, schoolEmail: e.target.value })}
              />
            </FormField>
            <FormField label="School Website">
              <Input
                disabled={!canEdit}
                value={form.schoolWebsite || ''}
                onChange={(e) => setForm({ ...form, schoolWebsite: e.target.value })}
              />
            </FormField>
            <FormField label="School Tagline / Motto" className="sm:col-span-2">
              <Input
                disabled={!canEdit}
                value={form.schoolMotto || ''}
                onChange={(e) => setForm({ ...form, schoolMotto: e.target.value })}
              />
            </FormField>
            <FormField label="Receipt Prefix">
              <Input
                disabled={!canEdit}
                value={form.receiptPrefix || ''}
                onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })}
              />
            </FormField>
            <FormField label="Payslip Prefix">
              <Input
                disabled={!canEdit}
                value={form.payslipPrefix || ''}
                onChange={(e) => setForm({ ...form, payslipPrefix: e.target.value })}
              />
            </FormField>
            <FormField label="Late Fine Enabled">
              <Select
                disabled={!canEdit}
                value={form.lateFineEnabled || 'true'}
                onChange={(e) =>
                  setForm({ ...form, lateFineEnabled: e.target.value })
                }
                options={[
                  { value: 'true', label: 'Enabled' },
                  { value: 'false', label: 'Disabled' },
                ]}
              />
            </FormField>
            <FormField label="Late Fine Rule">
              <Select
                disabled={!canEdit}
                value={form.lateFineType || 'PER_DAY'}
                onChange={(e) =>
                  setForm({ ...form, lateFineType: e.target.value })
                }
                options={[
                  { value: 'PER_DAY', label: 'Per Day Overdue' },
                  { value: 'FLAT', label: 'Flat Fine' },
                ]}
              />
            </FormField>
            <FormField label="Late Fine Amount (₹)">
              <Input
                type="number"
                disabled={!canEdit}
                value={form.lateFineAmount || '20'}
                onChange={(e) =>
                  setForm({ ...form, lateFineAmount: e.target.value })
                }
              />
            </FormField>
          </div>
          {canEdit && (
            <div className="pt-2">
              <Button onClick={handleSave}>Save Settings</Button>
            </div>
          )}
        </div>
      )}

      {tab === 'audit' && (
        <DataTable
          columns={[
            {
              key: 'time',
              header: 'Timestamp',
              render: (r) => formatDateTime(r.createdAt),
            },
            {
              key: 'user',
              header: 'Actor',
              render: (r) => (
                <div>
                  <p className="font-medium">{r.user?.name || 'System'}</p>
                  <p className="text-xs text-text-muted">{r.user?.role || ''}</p>
                </div>
              ),
            },
            {
              key: 'action',
              header: 'Action',
              render: (r) => <Badge variant="primary">{r.action}</Badge>,
            },
            {
              key: 'entity',
              header: 'Entity',
              render: (r) => `${r.entity} (${r.entityId.slice(0, 12)})`,
            },
          ]}
          data={auditLogs}
          keyExtractor={(r) => r.id}
          meta={auditMeta}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
