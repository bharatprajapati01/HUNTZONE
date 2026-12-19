import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      await register(form);
      toast('Operative registered. Welcome to HUNTZONE.', 'success');
      navigate('/home', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setFieldErrors(Object.fromEntries(Object.entries(err.details).map(([k, v]) => [k, v[0]])));
      }
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const field = (key, label, type, autoComplete) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input
        id={key}
        type={type}
        autoComplete={autoComplete}
        className="input"
        value={form[key]}
        onChange={update(key)}
        aria-invalid={!!fieldErrors[key]}
        required
      />
      {fieldErrors[key] && <p className="mt-1.5 text-sm text-danger">{fieldErrors[key]}</p>}
    </div>
  );

  return (
    <AuthLayout title="REGISTER" subtitle="Create your operative profile.">
      <form onSubmit={onSubmit} className="card space-y-5 p-6" noValidate>
        {field('username', 'Username', 'text', 'username')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password (8+ characters)', 'password', 'new-password')}
        {formError && !Object.keys(fieldErrors).length && <p role="alert" className="text-sm font-medium text-danger">{formError}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'CREATING…' : 'CREATE ACCOUNT'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account? <Link to="/login" className="font-semibold text-neon">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
