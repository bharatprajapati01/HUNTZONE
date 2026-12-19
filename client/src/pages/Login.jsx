import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      await login(form);
      toast('Welcome back, operative', 'success');
      navigate(location.state?.from || '/home', { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="LOGIN" subtitle="Enter the zone. Sign in to continue.">
      <form onSubmit={onSubmit} className="card space-y-5 p-6" noValidate>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={update('email')} required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" className="input" value={form.password} onChange={update('password')} required />
        </div>
        {errors.form && <p role="alert" className="text-sm font-medium text-danger">{errors.form}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'SIGNING IN…' : 'SIGN IN'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        New here? <Link to="/register" className="font-semibold text-neon">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
