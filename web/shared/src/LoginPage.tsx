import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from './auth';
import { Button, ErrorNotice, Field } from './ui';

const schema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof schema>;

export function LoginPage({ appName, tagline }: { appName: string; tagline: string }) {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<Values>({
    resolver: zodResolver(schema),
  });

  if (status === 'signed-in') return <Navigate to={from} replace />;

  const onSubmit = handleSubmit(async ({ email, password }) => {
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (e) {
      setError('root', { message: e instanceof Error ? e.message : 'Sign in failed' });
    }
  });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">{appName}</p>
        <h1>Sign in</h1>
        <p className="muted">{tagline}</p>
        <form onSubmit={onSubmit} noValidate className="stack">
          {errors.root && <ErrorNotice error={new Error(errors.root.message)} />}
          <Field label="Email" type="email" autoComplete="username" autoFocus error={errors.email?.message} {...register('email')} />
          <Field label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
          <Button type="submit" busy={isSubmitting} className="btn-block">
            {isSubmitting ? 'Signing in' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
