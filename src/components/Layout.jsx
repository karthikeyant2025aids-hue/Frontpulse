import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Layout({ children, search, setSearch }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/notifications').then(({ data }) => setNotifications(data.notifications)).catch(() => {});
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', { withCredentials: true });
    socket.on('task-assigned', task => setNotifications(old => [{ _id: Date.now(), type: 'TASK_ASSIGNED', message: `Assigned: ${task.title}`, read: false }, ...old]));
    socket.on('task-updated', task => setNotifications(old => [{ _id: Date.now(), type: 'TASK_UPDATED', message: `Updated: ${task.title}`, read: false }, ...old]));
    const markRead = () => setNotifications(old => old.map(n => ({ ...n, read: true })));
    window.addEventListener('notifications-read', markRead);
    return () => {
      window.removeEventListener('notifications-read', markRead);
      socket.disconnect();
    };
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  function goToAnalytics() {
    setMenuOpen(false);
    navigate('/#analytics');
    setTimeout(() => {
      const el = document.getElementById('analytics');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  const navLinks = (
    <>
      <NavLink to="/" end onClick={() => setMenuOpen(false)} className={({ isActive }) => `px-3 py-2.5 rounded-lg ${isActive ? 'bg-[#f0f1f2] font-bold' : 'text-muted'}`}>Tasks</NavLink>
      <button onClick={goToAnalytics} className="px-3 py-2.5 text-left text-muted rounded-lg hover:bg-[#f7f8fa]">Analytics</button>
      <NavLink to="/communications" onClick={() => setMenuOpen(false)} className={({ isActive }) => `px-3 py-2.5 rounded-lg ${isActive ? 'bg-[#f0f1f2] font-bold' : 'text-muted'}`}>Chat & Alerts</NavLink>
      <NavLink to="/settings" onClick={() => setMenuOpen(false)} className={({ isActive }) => `px-3 py-2.5 rounded-lg ${isActive ? 'bg-[#f0f1f2] font-bold' : 'text-muted'}`}>Settings</NavLink>
      {user && user.role === 'admin' && <NavLink to="/admin" onClick={() => setMenuOpen(false)} className={({ isActive }) => `px-3 py-2.5 rounded-lg ${isActive ? 'bg-[#f0f1f2] font-bold' : 'text-muted'}`}>Admin</NavLink>}
      <button onClick={handleLogout} className="mt-auto px-3 py-2.5 text-left text-[#a34d4d]">Log out</button>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <header className="h-16 bg-white border-b border-line px-4 md:px-5 flex items-center gap-3 md:gap-5 sticky top-0 z-20">
        <button type="button" onClick={() => setMenuOpen(v => !v)} className="md:hidden w-9 h-9 grid place-items-center rounded-lg border border-line text-sm" aria-label="Toggle menu">☰</button>
        <Link to="/" className="font-black text-xl tracking-tight md:min-w-48">PulseWorks</Link>
        {setSearch && (
          <label className="hidden md:flex items-center gap-2 flex-1 max-w-xl bg-[#f5f6f7] border border-[#e7e9ed] rounded-lg px-3 h-10">
            <span>⌕</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search" className="bg-transparent outline-none w-full" />
          </label>
        )}
        <div className="ml-auto flex items-center gap-3">
          <Link to="/communications" title="Notifications" className="relative w-9 h-9 grid place-items-center rounded-full bg-[#f3f4f5]">
            <span aria-hidden="true">♢</span>
            {notifications.some(n => !n.read) && <span className="absolute right-1 top-1 w-2 h-2 rounded-full bg-[#d99d13]" />}
          </Link>
          <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full bg-[#20242c] text-white font-bold" title={user ? user.name : ''}>
            {user && user.name ? user.name.charAt(0).toUpperCase() : ''}
          </button>
        </div>
      </header>
      {menuOpen && (
        <div className="md:hidden bg-white border-b border-line px-4 py-3 flex flex-col gap-1">
          {navLinks}
        </div>
      )}
      <div className="flex min-h-[calc(100vh-64px)]">
        <aside className="hidden md:flex w-48 border-r border-line bg-white py-6 px-3 flex-col gap-1">
          {navLinks}
        </aside>
        <main className="flex-1 min-w-0 p-5 md:p-8">
          {setSearch && (
            <label className="md:hidden flex items-center gap-2 mb-4 bg-white border border-line rounded-lg px-3 h-10">
              <span>⌕</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search" className="bg-transparent outline-none w-full" />
            </label>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
