import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import type { ClassItem, Student } from '@/types';
import { useAppDispatch } from '@/connection/store';
import {
  createStudentThunk,
  updateStudentThunk,
} from '@/connection/thunks/studentThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { Button, Input, Modal, Select } from '@/components/ui';
import { DatePicker, FileUpload, FormField } from '@/components/form';

const studentSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  dob: z.string().min(1, 'DOB is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  classId: z.string().min(1, 'Class is required'),
  sectionId: z.string().min(1, 'Section is required'),
  rollNumber: z.string().optional(),
  fatherName: z.string().trim().min(2, "Father's name is required"),
  motherName: z.string().trim().min(2, "Mother's name is required"),
  guardianPhone: z.string().trim().min(8, 'Phone is required'),
  altPhone: z.string().optional(),
  address: z.string().trim().min(3, 'Address is required'),
  previousSchool: z.string().optional(),
  medicalNotes: z.string().optional(),
  status: z.enum(['ACTIVE', 'WITHDRAWN', 'PASSED_OUT']),
});

type StudentFormValues = z.infer<typeof studentSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  classes: ClassItem[];
  editingStudent?: Student | null;
  onSuccess: () => void;
}

export function StudentFormModal({
  isOpen,
  onClose,
  classes,
  editingStudent,
  onSuccess,
}: Props) {
  const dispatch = useAppDispatch();
  const [photo, setPhoto] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      gender: 'MALE',
      status: 'ACTIVE',
    },
  });

  const selectedClassId = useWatch({ control, name: 'classId' });
  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const sections = selectedClass?.sections || [];

  useEffect(() => {
    if (editingStudent) {
      reset({
        name: editingStudent.name,
        dob: dayjs(editingStudent.dob).format('YYYY-MM-DD'),
        gender: editingStudent.gender,
        classId: editingStudent.classId,
        sectionId: editingStudent.sectionId,
        rollNumber: editingStudent.rollNumber || '',
        fatherName: editingStudent.fatherName,
        motherName: editingStudent.motherName,
        guardianPhone: editingStudent.guardianPhone,
        altPhone: editingStudent.altPhone || '',
        address: editingStudent.address,
        previousSchool: editingStudent.previousSchool || '',
        medicalNotes: editingStudent.medicalNotes || '',
        status: editingStudent.status,
      });
    } else {
      const firstClass = classes[0];
      reset({
        name: '',
        dob: '',
        gender: 'MALE',
        classId: firstClass?.id || '',
        sectionId: firstClass?.sections[0]?.id || '',
        rollNumber: '',
        fatherName: '',
        motherName: '',
        guardianPhone: '',
        altPhone: '',
        address: '',
        previousSchool: '',
        medicalNotes: '',
        status: 'ACTIVE',
      });
    }
  }, [editingStudent, classes, reset, isOpen]);

  const onSubmit = async (values: StudentFormValues) => {
    const fd = new FormData();
    Object.entries(values).forEach(([k, v]) => {
      if (v !== undefined && v !== '') fd.append(k, String(v));
    });
    if (photo) fd.append('photo', photo);

    const action = editingStudent
      ? await dispatch(updateStudentThunk({ id: editingStudent.id, formData: fd }))
      : await dispatch(createStudentThunk(fd));

    if (
      createStudentThunk.fulfilled.match(action) ||
      updateStudentThunk.fulfilled.match(action)
    ) {
      dispatch(
        addToast({
          variant: 'success',
          message: editingStudent ? 'Student updated' : 'Student admitted',
        })
      );
      onSuccess();
      onClose();
    } else {
      dispatch(
        addToast({
          variant: 'error',
          message: (action.payload as string) || 'Failed to save student',
        })
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingStudent ? 'Edit Student' : 'New Student Admission'}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="student-form"
            loading={isSubmitting}
          >
            {editingStudent ? 'Save Changes' : 'Admit Student'}
          </Button>
        </>
      }
    >
      <form
        id="student-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
      >
        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary-700">
            Student Information
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Full Name" required error={errors.name?.message}>
              <Input {...register('name')} placeholder="Student full name" />
            </FormField>
            <FormField label="Date of Birth" required error={errors.dob?.message}>
              <DatePicker {...register('dob')} />
            </FormField>
            <FormField label="Gender" required error={errors.gender?.message}>
              <Select
                {...register('gender')}
                options={[
                  { value: 'MALE', label: 'Male' },
                  { value: 'FEMALE', label: 'Female' },
                  { value: 'OTHER', label: 'Other' },
                ]}
              />
            </FormField>
            <FormField label="Status" required error={errors.status?.message}>
              <Select
                {...register('status')}
                options={[
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'WITHDRAWN', label: 'Withdrawn' },
                  { value: 'PASSED_OUT', label: 'Passed Out' },
                ]}
              />
            </FormField>
            <FormField label="Class" required error={errors.classId?.message}>
              <Select
                value={selectedClassId || ''}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setValue('classId', nextId);
                  const nextCls = classes.find((c) => c.id === nextId);
                  setValue('sectionId', nextCls?.sections[0]?.id || '');
                }}
                options={classes.map((c) => ({ value: c.id, label: c.name }))}
              />
            </FormField>
            <FormField label="Section" required error={errors.sectionId?.message}>
              <Select
                {...register('sectionId')}
                options={sections.map((s) => ({ value: s.id, label: `Section ${s.name}` }))}
              />
            </FormField>
            <FormField label="Roll Number">
              <Input {...register('rollNumber')} placeholder="Optional" />
            </FormField>
            <FormField label="Student Photo (Max 2 MB)">
              <FileUpload
                label="Upload Photo"
                previewUrl={editingStudent?.photoUrl}
                onFileSelect={setPhoto}
              />
            </FormField>
          </div>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary-700">
            Guardian & Contact Details
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Father's Name" required error={errors.fatherName?.message}>
              <Input {...register('fatherName')} />
            </FormField>
            <FormField label="Mother's Name" required error={errors.motherName?.message}>
              <Input {...register('motherName')} />
            </FormField>
            <FormField label="Guardian Phone" required error={errors.guardianPhone?.message}>
              <Input {...register('guardianPhone')} />
            </FormField>
            <FormField label="Alternate Phone">
              <Input {...register('altPhone')} />
            </FormField>
            <FormField
              label="Address"
              required
              error={errors.address?.message}
              className="sm:col-span-2"
            >
              <Input {...register('address')} />
            </FormField>
            <FormField label="Previous School">
              <Input {...register('previousSchool')} />
            </FormField>
            <FormField label="Medical Notes">
              <Input {...register('medicalNotes')} />
            </FormField>
          </div>
        </div>
      </form>
    </Modal>
  );
}
