import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import { fetchMyTeacherProfileThunk } from '@/connection/thunks/teacherThunks';
import { changePasswordThunk } from '@/connection/thunks/authThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { formatDate } from '@/utils/formatters';
import { Avatar, Badge, Button, Input, Spinner } from '@/components/ui';
import { FormField } from '@/components/form';
import { PageHeader } from '@/components/layout';

export function TeacherProfilePage() {
  const dispatch = useAppDispatch();
  const { selected, detailLoading } = useAppSelector((s) => s.teacher);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    dispatch(fetchMyTeacherProfileThunk());
  }, [dispatch]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await dispatch(
      changePasswordThunk({ currentPassword, newPassword })
    );
    if (changePasswordThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Password updated' }));
      setCurrentPassword('');
      setNewPassword('');
    } else {
      dispatch(
        addToast({
          variant: 'error',
          message: res.payload || 'Could not update password',
        })
      );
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
        title="My Profile"
        subtitle="View your employment details and manage account security"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border-soft bg-surface p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-4">
            <Avatar src={selected.photoUrl} name={selected.name} size="xl" />
            <div>
              <h2 className="font-heading text-lg font-bold">{selected.name}</h2>
              <p className="text-sm text-text-muted">
                {selected.employeeId} • {selected.designation}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selected.subjects?.map((s) => (
                  <Badge key={s.id} variant="primary">
                    {s.subject.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 text-sm pt-2">
            <div>
              <p className="text-xs text-text-muted">Phone</p>
              <p className="font-medium">{selected.phone}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Email</p>
              <p className="font-medium">{selected.email || selected.user?.email}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Qualification</p>
              <p className="font-medium">{selected.qualification}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Joining Date</p>
              <p className="font-medium">{formatDate(selected.joiningDate)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-text-muted">Address</p>
              <p className="font-medium">{selected.address}</p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="rounded-xl border border-border-soft bg-surface p-6 space-y-3"
        >
          <h3 className="font-semibold text-text-main">Change Password</h3>
          <FormField label="Current Password" required>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </FormField>
          <FormField label="New Password (min 8 chars)" required>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </FormField>
          <Button type="submit" className="w-full">
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
