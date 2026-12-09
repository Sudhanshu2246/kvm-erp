import { useState } from 'react';
import { useAppDispatch } from '@/connection/store';
import { importStudentsThunk } from '@/connection/thunks/studentThunks';
import { addToast } from '@/connection/slices/toastSlice';
import { Button, Modal } from '@/components/ui';
import { FileUpload } from '@/components/form';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ImportStudentsModal({ isOpen, onClose, onSuccess }: Props) {
  const dispatch = useAppDispatch();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await dispatch(importStudentsThunk(fd));
    setLoading(false);

    if (importStudentsThunk.fulfilled.match(res)) {
      dispatch(
        addToast({
          variant: 'success',
          message: `Imported ${res.payload.imported} student(s). Errors: ${res.payload.errors.length}`,
        })
      );
      onSuccess();
      onClose();
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Import failed' }));
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Bulk Import Students"
      subtitle="Upload CSV or Excel (.xlsx) with columns: name, class, section, gender, dob, father_name, mother_name, guardian_phone, address"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!file} loading={loading} onClick={handleImport}>
            Import File
          </Button>
        </>
      }
    >
      <FileUpload
        accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        maxSizeMB={5}
        label="Select CSV / Excel"
        onFileSelect={setFile}
      />
    </Modal>
  );
}
