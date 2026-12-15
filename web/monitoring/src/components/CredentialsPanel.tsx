import { useState } from 'react';
import { Button, Notice } from '@wfh/shared';

/** The initial sign-in, which the API returns only once. */
export function CredentialsPanel({ credentials }: { credentials: { email: string; password: string } }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Email: ${credentials.email}\nPassword: ${credentials.password}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="panel credentials" aria-label="Initial sign-in">
      <h2>Initial sign-in</h2>
      <Notice kind="warning">
        This password is shown only once. Copy it now and give it to the employee. They must change it when they first sign in.
      </Notice>
      <dl className="details">
        <dt>Email</dt>
        <dd>{credentials.email}</dd>
        <dt>Password</dt>
        <dd className="mono" data-testid="initial-password">{credentials.password}</dd>
      </dl>
      <div className="row">
        <Button variant="secondary" onClick={copy}>{copied ? 'Copied' : 'Copy sign-in details'}</Button>
      </div>
    </section>
  );
}
