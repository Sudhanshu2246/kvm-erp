import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiEdit2, FiEye, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchSubjectsThunk } from '@/connection/thunks/academicThunks';
import {
  deleteTeacherThunk,
  fetchTeachersThunk,
} from '@/connection/thunks/teacherThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth, useDebounce, usePagination } from '@/hooks';
import { UserRole, type Teacher } from '@/types';
import { Avatar, Badge, Button, Select } from '@/components/ui';
import { DataTable, type ColumnDef } from '@/components/table';
import { ConfirmDialog } from '@/components/feedback';
import { PageHeader } from '@/components/layout';
import { TeacherFormModal } from './components/TeacherFormModal';

export function TeachersPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canEdit = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);

  const { items, meta, loading, error } = useAppSelector((s) => s.teacher);
  const { subjects } = useAppSelector((s) => s.academic);

  const { page, setPage, resetPage } = usePagination();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const debouncedSearch = useDebounce(search);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [deleting, setDeleting] = useState<Teacher | null>(null);

  const reload = () => {
    dispatch(
      fetchTeachersThunk({
        page,
        search: debouncedSearch || undefined,
        status: status || undefined,
      })
    );
  };

  useEffect(() => {
    dispatch(fetchSubjectsThunk());
  }, [dispatch]);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, status]);

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await dispatch(deleteTeacherThunk(deleting.id));
    if (deleteTeacherThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Teacher removed' }));
      setDeleting(null);
      reload();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const columns: ColumnDef<Teacher>[] = [
    {
      key: 'teacher',
      header: 'Teacher',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar src={r.photoUrl} name={r.name} size="sm" />
          <div>
            <p className="font-medium text-text-main">{r.name}</p>
            <p className="text-xs text-text-muted">{r.employeeId}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'designation',
      header: 'Designation',
      render: (r) => r.designation,
    },
    {
      key: 'subjects',
      header: 'Subjects',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.subjects?.slice(0, 3).map((s) => (
            <Badge key={s.id} variant="primary">
              {s.subject.code}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (r) => r.phone,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/teachers/${r.id}`)}
          >
            <FiEye className="h-4 w-4" />
          </Button>
          {canEdit && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(r);
                  setFormOpen(true);
                }}
              >
                <FiEdit2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleting(r)}
              >
                <FiTrash2 className="h-4 w-4 text-danger-600" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers"
        subtitle="Manage faculty profiles, subjects, class assignments, and payroll links"
        actions={
          canEdit && (
            <Button
              leftIcon={<FiPlus />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              Add Teacher
            </Button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={items}
        keyExtractor={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={reload}
        meta={meta}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search name, employee ID, designation..."
        onRowClick={(r) => navigate(`/teachers/${r.id}`)}
        filters={
          <div className="w-36">
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                resetPage();
              }}
              placeholder="All Statuses"
              options={[
                { value: 'ACTIVE', label: 'Active' },
                { value: 'INACTIVE', label: 'Inactive' },
                { value: 'RESIGNED', label: 'Resigned' },
              ]}
            />
          </div>
        }
      />

      <TeacherFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        subjects={subjects}
        editingTeacher={editing}
        onSuccess={reload}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Remove Teacher"
        message={`Are you sure you want to remove ${deleting?.name} (${deleting?.employeeId})?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
