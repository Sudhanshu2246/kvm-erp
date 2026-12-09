import { forwardRef, type InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui';

export type DatePickerProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  hasError?: boolean;
};

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  (props, ref) => {
    return <Input ref={ref} type="date" {...props} />;
  }
);

DatePicker.displayName = 'DatePicker';
