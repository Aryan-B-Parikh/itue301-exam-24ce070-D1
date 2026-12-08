import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'agent' ? '/agent' : '/my-parcels', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const regRes = await apiClient.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        });

        const regData = regRes.data;
        if (regData?.token) {
          const customer = regData.customer || regData.user || regData.data?.customer || { name, email, role: 'customer' };
          login({ customer, token: regData.token, role: customer.role || 'customer' });
          navigate('/my-parcels', { replace: true });
          return;
        }

        // If register didn't return a token directly, sign in immediately
        const loginRes = await apiClient.post('/auth/login', {
          email: email.trim(),
          password,
        });
        const loginData = loginRes.data;
        const customer = loginData.customer || loginData.user || loginData.data?.customer || { name, email };
        const userRole = loginData.role || customer?.role || 'customer';
        login({ customer, token: loginData.token, role: userRole });
        navigate(userRole === 'agent' ? '/agent' : '/my-parcels', { replace: true });
      } else {
        const res = await apiClient.post('/auth/login', {
          email: email.trim(),
          password,
        });
        const data = res.data;
        const customer = data.customer || data.user || data.data?.customer || { email };
        const userRole = data.role || customer?.role || 'customer';
        login({ customer, token: data.token, role: userRole });
        navigate(userRole === 'agent' ? '/agent' : '/my-parcels', { replace: true });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (mode === 'register' ? 'Registration failed. Please check your details.' : 'Invalid email or password.');
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  return (
    <section className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="subtitle">
            {mode === 'login'
              ? 'Sign in to book and track your SwiftParcel shipments.'
              : 'Register as a SwiftParcel customer in seconds.'}
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => toggleMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => toggleMode('register')}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <div className="form-field">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </section>
  );
}
