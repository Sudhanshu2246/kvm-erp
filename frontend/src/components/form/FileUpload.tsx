import { useRef, useState, type ChangeEvent } from 'react';
import { FiUploadCloud, FiX } from 'react-icons/fi';
import { Button } from '@/components/ui';
import { classNames } from '@/utils/helpers';

export interface FileUploadProps {
  accept?: string;
  maxSizeMB?: number;
  label?: string;
  onFileSelect: (file: File | null) => void;
  previewUrl?: string | null;
  className?: string;
}

export function FileUpload({
  accept = 'image/jpeg,image/png,image/webp',
  maxSizeMB = 2,
  label = 'Choose file',
  onFileSelect,
  previewUrl,
  className,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0] || null;
    if (!file) {
      setFileName('');
      onFileSelect(null);
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File must be smaller than ${maxSizeMB} MB`);
      e.target.value = '';
      return;
    }
    setFileName(file.name);
    onFileSelect(file);
  };

  const handleClear = () => {
    if (inputRef.current) inputRef.current.value = '';
    setFileName('');
    setError('');
    onFileSelect(null);
  };

  return (
    <div className={classNames('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-3">
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Preview"
            className="h-12 w-12 rounded-lg object-cover border border-border-soft"
          />
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          className="hidden"
        />
        <Button
          variant="outline"
          size="sm"
          leftIcon={<FiUploadCloud className="h-4 w-4" />}
          onClick={() => inputRef.current?.click()}
        >
          {label}
        </Button>
        {fileName && (
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <span className="max-w-[180px] truncate">{fileName}</span>
            <button
              type="button"
              onClick={handleClear}
              className="rounded p-0.5 hover:bg-bg-app cursor-pointer"
              aria-label="Clear file"
            >
              <FiX className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-danger-600">{error}</p>}
    </div>
  );
}
