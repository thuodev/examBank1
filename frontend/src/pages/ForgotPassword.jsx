// Forgot password page
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useToast } from '../components/Toast';

export function ForgotPassword() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setError('Email is required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(trimmed)) {
      setError('Invalid email format');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(trimmed);
      setSubmitted(true);
      toast.success('Check your email for the reset link');
    } catch (err) {
      const message =
        err.response?.data?.message || 'Could not send reset email. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-content">
      <div className="container" style={{ maxWidth: '460px', paddingTop: '2rem' }}>
        <div className="card">
          <div className="p-6">
            {submitted ? (
              <div className="text-center">
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '9999px',
                    background: 'rgba(184, 134, 47, 0.14)',
                    color: 'var(--amber)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <h1 className="text-2xl font-heading mb-2">Check your email</h1>
                <p className="text-gray-600 mb-6">
                  If an account exists for <strong>{email.trim()}</strong>, we&apos;ve sent a password reset link.
                  It expires in 1 hour.
                </p>
                <div className="space-y-3">
                  <Link to="/login" className="btn btn-primary btn-block">
                    Back to Sign In
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost btn-block btn-sm"
                    onClick={() => setSubmitted(false)}
                  >
                    Try a different email
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-heading text-center mb-2">Forgot Password</h1>
                <p className="text-gray-600 text-center mb-6">
                  Enter your account email and we&apos;ll send you a link to reset your password.
                </p>

                <form onSubmit={handleSubmit} noValidate>
                  <div className="form-group">
                    <label htmlFor="reset-email" className="form-label">Email</label>
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`form-input ${error ? 'error' : ''}`}
                      placeholder="you@university.edu"
                      autoComplete="email"
                      disabled={loading}
                    />
                    {error && <span className="error-message">{error}</span>}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-block btn-lg mt-2"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <div className="spinner" style={{ width: 20, height: 20 }} />
                        Sending link...
                      </>
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                </form>

                <p className="text-center text-sm text-gray-600 mt-6" style={{ marginBottom: 0 }}>
                  Remembered your password?{' '}
                  <Link to="/login" className="font-medium text-amber">
                    Sign In
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
