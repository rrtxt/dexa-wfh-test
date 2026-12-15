import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router';
import { useAuth } from './auth';
import { api, ApiError } from './api';
import { Button, ErrorNotice, Field, Notice } from './ui';

// Same rules as changePasswordSchema in libs/contracts.
const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'Use at least 8 characters').max(100, 'Use at most 100 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: 'Must be different from your current password',
    path: ['newPassword'],
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
type Values = z.infer<typeof schema>;

export function ChangePasswordPage() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const forced = !!user?.mustChangePassword;

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<Values>({
    resolver: zodResolver(schema),
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await api('/auth/password', { method: 'PATCH', body: { currentPassword, newPassword } });
      // A password change signs out every device, this one included.
      if (user) await login(user.email, newPassword);
      navigate('/', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 400 && /current password/i.test(e.message)) {
        setError('currentPassword', { message: e.message });
      } else {
        setError('root', { message: e instanceof Error ? e.message : 'Could not change password' });
      }
    }
  });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Change password</h1>
        {forced && (
          <Notice kind="warning">You are using the password HR gave you. Set your own password to continue.</Notice>
        )}
        <form onSubmit={onSubmit} noValidate className="stack">
          {errors.root && <ErrorNotice error={new Error(errors.root.message)} />}
          <Field label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
          <Field label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." error={errors.newPassword?.message} {...register('newPassword')} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          <div className="row">
            <Button type="submit" busy={isSubmitting}>
              {isSubmitting ? 'Saving' : 'Change password'}
            </Button>
            {forced ? (
              <Button variant="ghost" onClick={logout}>Sign out</Button>
            ) : (
              <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
