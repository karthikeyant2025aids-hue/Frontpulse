import { useState } from 'react';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [preferences, setPreferences] = useState({
    emailNotifications: user && user.preferences && typeof user.preferences.emailNotifications === 'boolean' ? user.preferences.emailNotifications : true,
    desktopNotifications: user && user.preferences && typeof user.preferences.desktopNotifications === 'boolean' ? user.preferences.desktopNotifications : false
  });

  async function save() {
    setSaving(true);
    setErrorMessage('');
    try {
      const { data } = await api.patch('/users/me/preferences', preferences);
      setUser(current => ({ ...current, preferences: data.user.preferences }));
      setSaved(true);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to save settings');
      setSaved(false);
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>
        <div className="card p-6 space-y-5">
          <label className="flex items-center justify-between"><span><b>Email notifications</b><div className="text-sm text-muted">Email alert preference</div></span><input type="checkbox" checked={preferences.emailNotifications} onChange={event => setPreferences(value => ({ ...value, emailNotifications: event.target.checked }))} /></label>
          <label className="flex items-center justify-between"><span><b>Desktop notifications</b><div className="text-sm text-muted">Desktop alert preference</div></span><input type="checkbox" checked={preferences.desktopNotifications} onChange={event => setPreferences(value => ({ ...value, desktopNotifications: event.target.checked }))} /></label>
          {saved && <p className="text-sm text-[#44774a]">Settings saved</p>}
          {errorMessage && <p className="text-sm text-[#a34d4d]">{errorMessage}</p>}
          <button onClick={save} disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save settings'}</button>
        </div>
      </div>
    </Layout>
  );
}
