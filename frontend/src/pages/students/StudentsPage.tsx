import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiDownload,
  FiEdit2,
  FiEye,
  FiPlus,
  FiTrash2,
  FiUpload,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchClassesThunk } from '@/connection/thunks/academicThunks';
import {
  deleteStudentThunk,
  exportStudentsThunk,
  fetchStudentsThunk,
} from '@/connection/thunks/studentThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth, useDebounce, usePagination } from '@/hooks';
import { UserRole, type Student } from '@/types';
import { Avatar, Badge, Button, Select } from '@/components/ui';
import { DataTable, type ColumnDef } from '@/components/table';
import { ConfirmDialog } from '@/components/feedback';
import { PageHeader } from '@/components/layout';
import { StudentFormModal } from './components/StudentFormModal';
import { ImportStudentsModal } from './components/ImportStudentsModal';

export function StudentsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canEdit = hasRole(UserRole.SUPER_ADMIN, UserRole.MANAGER);

  const { items, meta, loading, error } = useAppSelector((s) => s.student);
  const { classes } = useAppSelector((s) => s.academic);

  const { page, setPage, resetPage } = usePagination();
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const debouncedSearch = useDebounce(search);

  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);

  const reload = () => {
    dispatch(
      fetchStudentsThunk({
        page,
        search: debouncedSearch || undefined,
        classId: classId || undefined,
        status: status || undefined,
      })
    );
  };

  useEffect(() => {
    dispatch(fetchClassesThunk());
  }, [dispatch]);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, classId, status]);

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await dispatch(deleteStudentThunk(deleting.id));
    if (deleteStudentThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Student removed' }));
      setDeleting(null);
      reload();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const columns: ColumnDef<Student>[] = [
    {
      key: 'student',
      header: 'Student',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar src={r.photoUrl} name={r.name} size="sm" />
          <div>
            <p className="font-medium text-text-main">{r.name}</p>
            <p className="text-xs text-text-muted">{r.admissionNo}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'class',
      header: 'Class / Sec',
      render: (r) => (
        <span>
          {r.class?.name} ({r.section?.name})
        </span>
      ),
    },
    {
      key: 'fatherName',
      header: "Father's Name",
      render: (r) => r.fatherName,
    },
    {
      key: 'phone',
      header: 'Guardian Phone',
      render: (r) => r.guardianPhone,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          variant={
            r.status === 'ACTIVE'
              ? 'success'
              : r.status === 'WITHDRAWN'
                ? 'danger'
                : 'neutral'
          }
        >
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
            onClick={() => navigate(`/students/${r.id}`)}
            aria-label="View student"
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
                aria-label="Edit student"
              >
                <FiEdit2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleting(r)}
                aria-label="Delete student"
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
        title="Students"
        subtitle="Manage student admissions, profiles, documents, and promotions"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              leftIcon={<FiDownload />}
              onClick={() => dispatch(exportStudentsThunk({ classId: classId || undefined, status: status || undefined }))}
            >
              Export Excel
            </Button>
            {canEdit && (
              <>
                <Button
                  variant="outline"
                  leftIcon={<FiUpload />}
                  onClick={() => setImportOpen(true)}
                >
                  Bulk Import
                </Button>
                <Button
                  leftIcon={<FiPlus />}
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  Admit Student
                </Button>
              </>
            )}
          </div>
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
        searchPlaceholder="Search name, admission no, phone..."
        onRowClick={(r) => navigate(`/students/${r.id}`)}
        filters={
          <>
            <div className="w-40">
              <Select
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  resetPage();
                }}
                placeholder="All Classes"
                options={classes.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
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
                  { value: 'WITHDRAWN', label: 'Withdrawn' },
                  { value: 'PASSED_OUT', label: 'Passed Out' },
                ]}
              />
            </div>
          </>
        }
      />

      <StudentFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        classes={classes}
        editingStudent={editing}
        onSuccess={reload}
      />

      <ImportStudentsModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={reload}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Remove Student"
        message={`Are you sure you want to remove ${deleting?.name} (${deleting?.admissionNo})?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
