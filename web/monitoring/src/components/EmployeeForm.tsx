import { useForm } from 'react-hook-form';
import type { UseFormSetError } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ApiError, Button, ErrorNotice, Field } from '@wfh/shared';
import type { EmployeeInput } from '../queries';

// Same limits as createEmployeeSchema in libs/contracts.
const required = (label: string, max: number) =>
  z.string().trim().min(1, `Enter ${label}`).max(max, `Use at most ${max} characters`);

const schema = z.object({
  nip: required('the NIP', 12),
  fullname: required('the full name', 100),
  email: z.email('Enter a valid email address').max(100, 'Use at most 100 characters'),
  phone: z.string().trim().max(20, 'Use at most 20 characters'),
  position: required('the position', 100),
  department: required('the department', 100),
  password: z.union([z.literal(''), z.string().min(8, 'Use at least 8 characters').max(100, 'Use at most 100 characters')]),
});
export type EmployeeFormValues = z.infer<typeof schema>;

const EMPTY: EmployeeFormValues = { nip: '', fullname: '', email: '', phone: '', position: '', department: '', password: '' };

interface EmployeeFormProps {
  mode: 'create' | 'edit';
  defaultValues?: Partial<EmployeeFormValues>;
  /** Locks the email field, with the reason shown under it. */
  emailLockedReason?: string;
  submitLabel: string;
  onSubmit(values: EmployeeFormValues, changed: Partial<EmployeeInput>, setError: UseFormSetError<EmployeeFormValues>): Promise<void>;
  onCancel(): void;
}

export function EmployeeForm({ mode, defaultValues, emailLockedReason, submitLabel, onSubmit, onCancel }: EmployeeFormProps) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting, dirtyFields, isDirty } } = useForm<EmployeeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ...EMPTY, ...defaultValues },
  });

  const submit = handleSubmit(async (values) => {
    const changed = Object.fromEntries(
      (Object.keys(dirtyFields) as (keyof EmployeeFormValues)[])
        .filter((k) => k !== 'password')
        .map((k) => [k, values[k]]),
    ) as Partial<EmployeeInput>;
    try {
      await onSubmit(values, changed, setError);
    } catch (e) {
      applyServerError(e, setError);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="stack form-grid-wrap">
      {errors.root && <ErrorNotice error={new Error(errors.root.message)} />}
      <div className="form-grid">
        <Field label="NIP" autoComplete="off" className="mono-input" error={errors.nip?.message} {...register('nip')} />
        <Field label="Full name" autoComplete="off" error={errors.fullname?.message} {...register('fullname')} />
        <Field
          label="Email"
          type="email"
          autoComplete="off"
          disabled={!!emailLockedReason}
          hint={emailLockedReason ?? (mode === 'edit' ? 'Also changes the email this employee signs in with.' : 'The employee signs in with this email.')}
          error={errors.email?.message}
          {...register('email')}
        />
        <Field label="Phone (optional)" type="tel" autoComplete="off" error={errors.phone?.message} {...register('phone')} />
        <Field label="Position" autoComplete="off" error={errors.position?.message} {...register('position')} />
        <Field label="Department" autoComplete="off" error={errors.department?.message} {...register('department')} />
        {mode === 'create' && (
          <Field
            label="Initial password (optional)"
            type="text"
            autoComplete="new-password"
            hint="Leave empty to generate one. The employee must change it when they first sign in."
            error={errors.password?.message}
            {...register('password')}
          />
        )}
      </div>
      <div className="row">
        <Button type="submit" busy={isSubmitting} disabled={mode === 'edit' && !isDirty}>
          {isSubmitting ? 'Saving' : submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

/** Puts "field: message" errors on their fields and anything else above the form. */
function applyServerError(e: unknown, setError: UseFormSetError<EmployeeFormValues>) {
  if (e instanceof ApiError) {
    const fields = e.fieldErrors();
    const known = Object.keys(fields).filter((k) => k in EMPTY) as (keyof EmployeeFormValues)[];
    known.forEach((k) => setError(k, { message: fields[k] }));
    if (known.length) return;
    if (e.status === 409) return setError('root', { message: 'Another employee already has this NIP or email.' });
  }
  setError('root', { message: e instanceof Error ? e.message : 'Could not save' });
}
