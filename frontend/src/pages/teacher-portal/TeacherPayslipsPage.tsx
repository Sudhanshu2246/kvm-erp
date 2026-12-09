import { useEffect } from 'react';
import { FiDownload } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  downloadPayslipPdfThunk,
  fetchMyPayslipsThunk,
} from '@/connection/thunks/salaryThunks';
import { usePagination } from '@/hooks';
import { formatCurrency, formatDate, formatMonthYear } from '@/utils/formatters';
import { Badge, Button } from '@/components/ui';
import { DataTable } from '@/components/table';
import { PageHeader } from '@/components/layout';

export function TeacherPayslipsPage() {
  const dispatch = useAppDispatch();
  const { payments, meta, loading } = useAppSelector((s) => s.salary);
  const { page, setPage } = usePagination();

  useEffect(() => {
    dispatch(fetchMyPayslipsThunk({ page }));
  }, [page, dispatch]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Payslips"
        subtitle="View and download your monthly salary statements"
      />

      <DataTable
        columns={[
          { key: 'payslipNo', header: 'Payslip No', render: (r) => r.payslipNo },
          {
            key: 'month',
            header: 'Month',
            render: (r) => formatMonthYear(r.month, r.year),
          },
          { key: 'gross', header: 'Gross', render: (r) => formatCurrency(r.gross) },
          {
            key: 'net',
            header: 'Net Pay',
            render: (r) => (
              <span className="font-semibold text-primary-900">
                {formatCurrency(r.net)}
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <Badge variant={r.status === 'PAID' ? 'success' : 'warning'}>
                {r.status}
              </Badge>
            ),
          },
          {
            key: 'paidOn',
            header: 'Paid On',
            render: (r) => formatDate(r.paidOn),
          },
          {
            key: 'actions',
            header: 'PDF',
            render: (r) => (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<FiDownload />}
                onClick={() => dispatch(downloadPayslipPdfThunk(r.id))}
              >
                Download
              </Button>
            ),
          },
        ]}
        data={payments}
        keyExtractor={(r) => r.id}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
      />
    </div>
  );
}
