// Email service using Resend HTTP API (zero extra dependencies)
import { env } from '../config/env.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendPasswordResetEmail({ to, displayName, resetUrl }) {
  const subject = 'Reset your ExamBank password';
  const greeting = displayName ? `Hi ${displayName},` : 'Hi,';
  const safeGreeting = escapeHtml(greeting);
  const safeUrl = escapeHtml(resetUrl);

  const text = [
    greeting,
    '',
    'We received a request to reset your ExamBank password.',
    'Open the link below to choose a new password (this link expires in 1 hour):',
    '',
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, system-ui, -apple-system, sans-serif; background: #FBF8F3; padding: 32px 16px; color: #14213D;">
      <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e5e5e5;">
        <h1 style="font-family: Georgia, serif; font-size: 24px; margin: 0 0 16px; color: #14213D;">ExamBank</h1>
        <p style="margin: 0 0 12px; line-height: 1.6;">${safeGreeting}</p>
        <p style="margin: 0 0 24px; line-height: 1.6;">
          We received a request to reset your ExamBank password. Click the button below to choose a new one.
          This link expires in <strong>1 hour</strong>.
        </p>
        <p style="margin: 0 0 24px; text-align: center;">
          <a href="${safeUrl}" style="display: inline-block; background: #B8862F; color: #14213D; font-weight: 600; text-decoration: none; padding: 12px 24px; border-radius: 8px;">
            Reset Password
          </a>
        </p>
        <p style="margin: 0 0 8px; font-size: 13px; color: #525252;">Or copy and paste this link into your browser:</p>
        <p style="margin: 0 0 24px; font-size: 12px; color: #525252; word-break: break-all;">${safeUrl}</p>
        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
        <p style="margin: 0; font-size: 12px; color: #737373;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  if (!env.email.resendApiKey) {
    if (env.nodeEnv !== 'production') {
      console.log('\n[DEV EMAIL] RESEND_API_KEY not set — password reset link for', to);
      console.log(resetUrl + '\n');
      return { delivered: false, devLogged: true };
    }
    console.error('RESEND_API_KEY is not configured; cannot send password reset email.');
    throw new Error('Email service is not configured');
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.email.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.email.from,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error('Resend API error:', res.status, body);
    throw new Error('Failed to send reset email');
  }

  return { delivered: true };
}
