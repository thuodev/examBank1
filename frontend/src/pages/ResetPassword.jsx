// Reset password page (reached from email reset link)
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useToast } from '../components/Toast';
import { PasswordInput } from '../components/PasswordInput';

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { toast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      newErrors.password = 'Must include uppercase, lowercase, and a number';
    }

    if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validate()) return;

    setLoading(true);
    try {
      await authApi.resetPassword({ token, password });
      setSuccess(true);
      toast.success('Password reset successfully!');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'This reset link is invalid or has expired. Please request a new one.';
      setApiError(message);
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
            {!token ? (
              <div className="text-center">
                <h1 className="text-2xl font-heading mb-2">Invalid Reset Link</h1>
                <p className="text-gray-600 mb-6">
                  This password reset link is missing its token. Please request a new reset email.
                </p>
                <Link to="/forgot-password" className="btn btn-primary btn-block">
                  Request New Link
                </Link>
              </div>
            ) : success ? (
              <div className="text-center">
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '9999px',
                    background: '#dcfce7',
                    color: '#166534',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <h1 className="text-2xl font-heading mb-2">Password Updated</h1>
                <p className="text-gray-600 mb-6">
                  Your password has been reset. You can now sign in with your new password.
                </p>
                <Link to="/login" className="btn btn-primary btn-block">
                  Sign In
                </Link>
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-heading text-center mb-2">Reset Password</h1>
                <p className="text-gray-600 text-center mb-6">
                  Choose a strong new password for your ExamBank account.
                </p>

                {apiError && (
                  <div className="alert alert-error" role="alert">
                    <p className="text-sm" style={{ marginBottom: '0.5rem' }}>{apiError}</p>
                    <Link to="/forgot-password" className="text-sm font-medium" style={{ textDecoration: 'underline', color: 'inherit' }}>
                      Request a new reset link
                    </Link>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="form-group">
                    <label htmlFor="new-password" className="form-label">New Password</label>
                    <PasswordInput
                      id="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`form-input ${errors.password ? 'error' : ''}`}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    {errors.password && <span className="error-message">{errors.password}</span>}
                    <p className="help-text">Min 8 chars, with uppercase, lowercase, and number</p>
                  </div>

                  <div className="form-group">
                    <label htmlFor="confirm-new-password" className="form-label">Confirm Password</label>
                    <PasswordInput
                      id="confirm-new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    {errors.confirmPassword && (
                      <span className="error-message">{errors.confirmPassword}</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-block btn-lg mt-2"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <div className="spinner" style={{ width: 20, height: 20 }} />
                        Resetting...
                      </>
                    ) : (
                      'Reset Password'
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
