import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import type { SubjectItem, Teacher } from '@/types';
import { useAppDispatch } from '@/connection/store';
import {
  createTeacherThunk,
  updateTeacherThunk,
} from '@/connection/thunks/teacherThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { Button, Input, Modal, Select } from '@/components/ui';
import { DatePicker, FileUpload, FormField } from '@/components/form';

const teacherSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  phone: z.string().trim().min(8, 'Phone is required'),
  email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
  address: z.string().trim().min(3, 'Address is required'),
  qualification: z.string().trim().min(2, 'Qualification is required'),
  designation: z.string().trim().min(2, 'Designation is required'),
  joiningDate: z.string().min(1, 'Joining date is required'),
  bankName: z.string().optional(),
  accountNo: z.string().optional(),
  ifsc: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'RESIGNED']),
  createLogin: z.boolean().optional(),
  subjectIds: z.array(z.string()).optional(),
});

type TeacherFormValues = z.infer<typeof teacherSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  subjects: SubjectItem[];
  editingTeacher?: Teacher | null;
  onSuccess: () => void;
}

export function TeacherFormModal({
  isOpen,
  onClose,
  subjects,
  editingTeacher,
  onSuccess,
}: Props) {
  const dispatch = useAppDispatch();
  const [photo, setPhoto] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: { status: 'ACTIVE', createLogin: false, subjectIds: [] },
  });

  const selectedSubjects = useWatch({ control, name: 'subjectIds' }) || [];

  useEffect(() => {
    if (editingTeacher) {
      reset({
        name: editingTeacher.name,
        phone: editingTeacher.phone,
        email: editingTeacher.email || '',
        address: editingTeacher.address,
        qualification: editingTeacher.qualification,
        designation: editingTeacher.designation,
        joiningDate: dayjs(editingTeacher.joiningDate).format('YYYY-MM-DD'),
        bankName: editingTeacher.bankName || '',
        accountNo: editingTeacher.accountNo || '',
        ifsc: editingTeacher.ifsc || '',
        status: editingTeacher.status,
        createLogin: false,
        subjectIds: editingTeacher.subjects?.map((s) => s.subjectId) || [],
      });
    } else {
      reset({
        name: '',
        phone: '',
        email: '',
        address: '',
        qualification: '',
        designation: '',
        joiningDate: dayjs().format('YYYY-MM-DD'),
        bankName: '',
        accountNo: '',
        ifsc: '',
        status: 'ACTIVE',
        createLogin: true,
        subjectIds: [],
      });
    }
  }, [editingTeacher, reset, isOpen]);

  const toggleSubject = (id: string) => {
    const next = selectedSubjects.includes(id)
      ? selectedSubjects.filter((x) => x !== id)
      : [...selectedSubjects, id];
    setValue('subjectIds', next);
  };

  const onSubmit = async (values: TeacherFormValues) => {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => {
      if (k !== 'subjectIds' && v !== undefined && v !== '') {
        fd.append(k, String(v));
      }
    });
    selectedSubjects.forEach((sid) => fd.append('subjectIds[]', sid));
    if (photo) fd.append('photo', photo);

    const action = editingTeacher
      ? await dispatch(updateTeacherThunk({ id: editingTeacher.id, formData: fd }))
      : await dispatch(createTeacherThunk(fd));

    if (
      createTeacherThunk.fulfilled.match(action) ||
      updateTeacherThunk.fulfilled.match(action)
    ) {
      dispatch(
        addToast({
          variant: 'success',
          message: editingTeacher ? 'Teacher updated' : 'Teacher added',
        })
      );
      onSuccess();
      onClose();
    } else {
      dispatch(
        addToast({
          variant: 'error',
          message: (action.payload as string) || 'Failed to save teacher',
        })
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTeacher ? 'Edit Teacher' : 'Add Teacher'}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="teacher-form" loading={isSubmitting}>
            Save Teacher
          </Button>
        </>
      }
    >
      <form
        id="teacher-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Full Name" required error={errors.name?.message}>
            <Input {...register('name')} />
          </FormField>
          <FormField label="Phone" required error={errors.phone?.message}>
            <Input {...register('phone')} />
          </FormField>
          <FormField label="Email" error={errors.email?.message}>
            <Input {...register('email')} type="email" />
          </FormField>
          <FormField label="Designation" required error={errors.designation?.message}>
            <Input {...register('designation')} placeholder="e.g. PGT Mathematics" />
          </FormField>
          <FormField label="Qualification" required error={errors.qualification?.message}>
            <Input {...register('qualification')} placeholder="e.g. M.Sc., B.Ed." />
          </FormField>
          <FormField label="Joining Date" required error={errors.joiningDate?.message}>
            <DatePicker {...register('joiningDate')} />
          </FormField>
          <FormField label="Status">
            <Select
              {...register('status')}
              options={[
                { value: 'ACTIVE', label: 'Active' },
                { value: 'INACTIVE', label: 'Inactive' },
                { value: 'RESIGNED', label: 'Resigned' },
              ]}
            />
          </FormField>
          <FormField label="Photo">
            <FileUpload
              label="Upload Photo"
              previewUrl={editingTeacher?.photoUrl}
              onFileSelect={setPhoto}
            />
          </FormField>
          <FormField label="Address" required error={errors.address?.message} className="sm:col-span-2">
            <Input {...register('address')} />
          </FormField>
          <FormField label="Bank Name">
            <Input {...register('bankName')} />
          </FormField>
          <FormField label="Account Number">
            <Input {...register('accountNo')} />
          </FormField>
          <FormField label="IFSC Code">
            <Input {...register('ifsc')} />
          </FormField>
        </div>

        {!editingTeacher && (
          <label className="flex items-center gap-2 text-sm text-text-main">
            <input type="checkbox" {...register('createLogin')} className="h-4 w-4" />
            <span>Create Teacher portal login (default password: Teacher@12345)</span>
          </label>
        )}

        <div>
          <p className="mb-2 text-sm font-medium text-text-main">Subjects Taught</p>
          <div className="flex flex-wrap gap-2">
            {subjects.map((sub) => {
              const active = selectedSubjects.includes(sub.id);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => toggleSubject(sub.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer ${
                    active
                      ? 'bg-primary-700 text-white border-primary-700'
                      : 'bg-surface text-text-main border-border-soft hover:bg-bg-app'
                  }`}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
