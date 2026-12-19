import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { roomApi } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function JoinGame() {
  const navigate = useNavigate();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (code.length !== 6) return setError('Room codes are 6 characters');
    setSubmitting(true);
    try {
      await roomApi.join(code);
      toast('Joined the lobby', 'success');
      navigate(`/lobby/${code}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="safe-top px-5 pt-4">
      <Link to="/play" className="inline-flex items-center gap-1 text-sm text-muted"><ChevronLeft size={16} /> Back</Link>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-wide">JOIN GAME</h1>
      <p className="text-sm text-muted">Enter the six-character code from your host.</p>

      <form onSubmit={onSubmit} className="card mt-5 space-y-5 p-5" noValidate>
        <label className="block">
          <span className="label">Room code</span>
          <input
            className="input text-center font-display text-3xl font-bold tracking-[0.4em] uppercase"
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            aria-invalid={!!error}
            placeholder="XXXXXX"
          />
        </label>
        {error && <p role="alert" className="text-center text-sm font-medium text-danger">{error}</p>}
        <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? 'JOINING…' : 'JOIN LOBBY'}</button>
      </form>
    </div>
  );
}
