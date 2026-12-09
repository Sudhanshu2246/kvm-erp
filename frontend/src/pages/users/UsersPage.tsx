import { useEffect, useState } from 'react';
import { FiEdit2, FiEye, FiEyeOff, FiLock, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  createUserThunk,
  deleteUserThunk,
  fetchUsersThunk,
  toggleUserStatusThunk,
  updateUserThunk,
} from '@/connection/thunks/userThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { useAuth, useDebounce, usePagination } from '@/hooks';
import { UserRole, type ManagedUser } from '@/types';
import { ROLE_LABELS } from '@/utils/constants';
import { formatDateTime } from '@/utils/formatters';
import { Badge, Button, Input, Modal, Select } from '@/components/ui';
import { FormField } from '@/components/form';
import { DataTable } from '@/components/table';
import { PageHeader } from '@/components/layout';

export function UsersPage() {
  const dispatch = useAppDispatch();
  const { user: currentUser } = useAuth();
  const isManager = currentUser?.role === UserRole.MANAGER;

  const { items, meta, loading } = useAppSelector((s) => s.user);
  const { page, setPage, resetPage } = usePagination();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>(UserRole.TEACHER);

  useEffect(() => {
    dispatch(fetchUsersThunk({ page, search: debouncedSearch || undefined }));
  }, [page, debouncedSearch, dispatch]);

  const roleOptions = isManager
    ? [
        { value: UserRole.ACCOUNTANT, label: 'Accountant' },
        { value: UserRole.TEACHER, label: 'Teacher' },
      ]
    : [
        { value: UserRole.SUPER_ADMIN, label: 'Super Admin' },
        { value: UserRole.MANAGER, label: 'Manager' },
        { value: UserRole.ACCOUNTANT, label: 'Accountant' },
        { value: UserRole.TEACHER, label: 'Teacher' },
      ];

  const openCreate = () => {
    setEditing(null);
    setName('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setRole(UserRole.TEACHER);
    setModalOpen(true);
  };

  const openEdit = (u: ManagedUser) => {
    setEditing(u);
    setName(u.name);
    setEmail(u.email);
    setPassword('');
    setShowPassword(false);
    setRole(u.role);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const res = editing
      ? await dispatch(
          updateUserThunk({
            id: editing.id,
            name,
            email,
            role,
            ...(password ? { password } : {}),
          })
        )
      : await dispatch(createUserThunk({ name, email, password, role }));

    if (
      createUserThunk.fulfilled.match(res) ||
      updateUserThunk.fulfilled.match(res)
    ) {
      dispatch(
        addToast({
          variant: 'success',
          message: editing ? 'User updated' : 'User created',
        })
      );
      setModalOpen(false);
    } else {
      dispatch(
        addToast({
          variant: 'error',
          message: (res.payload as string) || 'Operation failed',
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Roles"
        subtitle={
          isManager
            ? 'Managers can create and manage Accountant and Teacher accounts'
            : 'Manage system access across Super Admin, Manager, Accountant, and Teacher roles'
        }
        actions={
          <Button leftIcon={<FiPlus />} onClick={openCreate}>
            Add User
          </Button>
        }
      />

      <DataTable
        columns={[
          {
            key: 'name',
            header: 'User',
            render: (r) => (
              <div>
                <p className="font-medium">{r.name}</p>
                <p className="text-xs text-text-muted">{r.email}</p>
              </div>
            ),
          },
          {
            key: 'role',
            header: 'Role',
            render: (r) => <Badge variant="primary">{ROLE_LABELS[r.role]}</Badge>,
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <Badge variant={r.isActive ? 'success' : 'danger'}>
                {r.isActive ? 'Active' : 'Inactive'}
              </Badge>
            ),
          },
          {
            key: 'lastLogin',
            header: 'Last Login',
            render: (r) => formatDateTime(r.lastLoginAt),
          },
          {
            key: 'actions',
            header: 'Actions',
            render: (r) => {
              const isSelf = r.id === currentUser?.id;
              const isProtectedSuperAdmin =
                r.role === UserRole.SUPER_ADMIN && !isSelf;
              const restrictedForManager =
                isManager &&
                (r.role === UserRole.SUPER_ADMIN || r.role === UserRole.MANAGER);

              if (isProtectedSuperAdmin || restrictedForManager) {
                return <span className="text-xs text-text-muted">Protected</span>;
              }
              return (
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(r)}>
                    <FiEdit2 className="h-4 w-4" />
                  </Button>
                  {!isSelf ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const res = await dispatch(
                            toggleUserStatusThunk({ id: r.id, isActive: !r.isActive })
                          );
                          if (toggleUserStatusThunk.rejected.match(res)) {
                            dispatch(
                              addToast({
                                variant: 'error',
                                message: res.payload || 'Cannot update',
                              })
                            );
                          }
                        }}
                      >
                        {r.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          const res = await dispatch(deleteUserThunk(r.id));
                          if (deleteUserThunk.rejected.match(res)) {
                            dispatch(
                              addToast({
                                variant: 'error',
                                message: res.payload || 'Cannot delete',
                              })
                            );
                          }
                        }}
                      >
                        <FiTrash2 className="h-4 w-4 text-danger-600" />
                      </Button>
                    </>
                  ) : (
                    <Badge variant="accent">Your Account</Badge>
                  )}
                </div>
              );
            },
          },
        ]}
        data={items}
        keyExtractor={(r) => r.id}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          resetPage();
        }}
        searchPlaceholder="Search name or email..."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User' : 'Create User'}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Full Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Email" required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>
          <FormField
            label={editing ? 'New Password (leave blank to keep)' : 'Password'}
            required={!editing}
          >
            <Input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editing ? 'Enter new password (optional)' : 'Minimum 8 characters'}
              leftIcon={<FiLock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="rounded p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <FiEyeOff className="h-4 w-4" />
                  ) : (
                    <FiEye className="h-4 w-4" />
                  )}
                </button>
              }
            />
          </FormField>
          <FormField label="Role" required>
            <Select
              value={role}
              disabled={editing?.id === currentUser?.id}
              onChange={(e) => setRole(e.target.value as UserRole)}
              options={roleOptions}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
