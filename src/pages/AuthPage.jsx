import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { user, login, register, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  if (!loading && user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      mode === 'login' ? await login(form) : await register(form);
      navigate('/');
    } catch (err) { setError(err.message || 'Invalid email or password'); }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <div className="h-9 flex items-center px-5 text-xs text-[#707680] border-b border-[#e7e9ed] bg-white">
        PulseWorks AI | development
      </div>
      <main className="min-h-[calc(100vh-36px)] grid place-items-center px-4">
        <form onSubmit={submit} className="card w-full max-w-[430px] p-8">
          <h1 className="text-center text-2xl font-bold mb-8">PulseWorks AI</h1>
          {mode === 'register' && (
            <label className="block mb-4 text-sm font-semibold">Name
              <input className="field mt-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required minLength={2} />
            </label>
          )}
          <label className="block mb-4 text-sm font-semibold">Email
            <input type="email" className="field mt-2" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </label>
          <label className="block mb-2 text-sm font-semibold">Password
            <input type="password" className="field mt-2" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
          </label>
          {error && <p className="text-sm text-[#b44a4a] my-3">{error}</p>}
          <button className="btn btn-primary w-full mt-4">{mode === 'login' ? 'Log in' : 'Create workspace'}</button>
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="block mx-auto mt-5 text-sm text-[#626a75] underline">
            {mode === 'login' ? 'New here? Create a workspace' : 'Already have an account? Log in'}
          </button>
        </form>
      </main>
    </div>
  );
}
