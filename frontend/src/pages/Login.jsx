// Login page
import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { PasswordInput } from '../components/PasswordInput';

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const from = location.state?.from?.pathname || '/';

  const validate = () => {
    const newErrors = {};
    if (!email) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email format';
    if (!password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed';
      toast.error(message);
      if (message.includes('password') || message.includes('email')) {
        setErrors({ form: message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-content">
      <div className="container">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6" style={{ textDecoration: 'none' }}>
              <span style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '2rem',
                fontWeight: 700,
                color: 'var(--ink)',
              }}>
                ExamBank
              </span>
            </Link>
            <h1 className="text-2xl font-heading">Welcome back</h1>
            <p className="text-gray-600 mt-2">Sign in to upload papers, vote, and request exams</p>
          </div>

          <div className="card p-6">
            <form onSubmit={handleSubmit} noValidate>
              {errors.form && (
                <div className="alert alert-error mb-4" role="alert">
                  {errors.form}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email" className="form-label">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@university.edu"
                  autoComplete="email"
                  disabled={loading}
                />
                {errors.email && <span className="error-message">{errors.email}</span>}
              </div>

              <div className="form-group">
                <div className="flex items-center justify-between" style={{ marginBottom: '0.375rem' }}>
                  <label htmlFor="password" className="form-label" style={{ marginBottom: 0 }}>Password</label>
                  <Link to="/forgot-password" className="text-sm font-medium text-amber">
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={loading}
                />
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg mt-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="spinner" style={{ width: 20, height: 20 }} />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Don't have an account?{' '}
                <Link to="/register" className="text-amber hover:underline font-medium">
                  Sign up
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-6 text-center text-sm text-gray-500">
            <p>Demo accounts (password: Student123!):</p>
            <p className="mt-1 font-mono text-xs">student1@exambank.com</p>
            <p className="font-mono text-xs">student2@exambank.com</p>
          </div>
        </div>
      </div>
    </main>
  );
}