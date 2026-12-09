import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TaskForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', status: 'Pending', priority: 'Medium', dueDate: '', assignedTo: '' });
  const [attachment, setAttachment] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && user.role === 'admin') {
      api.get('/users').then(({ data }) => setUsers(data.users.filter(item => item.active && item.role === 'member'))).catch(() => {});
    }
    if (id) api.get(`/tasks/${id}`).then(({ data }) => {
      const t = data.task;
      let dueDate = '';
      if (t.dueDate) dueDate = t.dueDate.slice(0, 10);
      let assignedTo = '';
      if (t.assignedTo) {
        if (t.assignedTo.id) assignedTo = t.assignedTo.id;
        else if (t.assignedTo._id) assignedTo = t.assignedTo._id;
      }
      setForm({ title: t.title, description: t.description, status: t.status, priority: t.priority, dueDate, assignedTo });
    }).catch(() => navigate('/'));
  }, [id, user]);

  function update(field, value) { setForm(v => ({ ...v, [field]: value })); }

  async function save(e) {
    e.preventDefault();
    const nextErrors = {};
    if (form.title.length < 3 || form.title.length > 120) nextErrors.title = 'Title must be 3-120 characters';
    if (!form.description) nextErrors.description = 'Description is required';
    if (!form.dueDate) nextErrors.dueDate = 'Due date is required';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    try {
      const payload = { ...form };
      if (user && user.role === 'admin') payload.assignedTo = form.assignedTo || null;
      else delete payload.assignedTo;
      let savedTaskId = id;
      if (id) {
        await api.patch(`/tasks/${id}`, payload);
      } else {
        const { data } = await api.post('/tasks', payload);
        savedTaskId = data.task._id;
      }
      if (attachment && savedTaskId) {
        const fileData = new FormData();
        fileData.append('file', attachment);
        await api.post(`/tasks/${savedTaskId}/attachments`, fileData, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      navigate('/');
    } catch (error) { setErrors({ general: error.message }); }
    finally { setSaving(false); }
  }

  return (
    <Layout>
      <div className="max-w-xl mx-auto mt-4">
        <div className="card p-7">
          <h1 className="text-xl font-bold mb-6">{id ? 'Edit Task' : 'New Task'}</h1>
          <form onSubmit={save}>
            <label className="block text-sm font-semibold mb-1">Title</label>
            <input className="field mb-1" value={form.title} onChange={e => update('title', e.target.value)} />
            {errors.title && <p className="text-xs text-[#b44a4a] mb-3">{errors.title}</p>}
            <label className="block text-sm font-semibold mt-4 mb-1">Description</label>
            <textarea className="field min-h-28 resize-y" value={form.description} onChange={e => update('description', e.target.value)} />
            {errors.description && <p className="text-xs text-[#b44a4a]">{errors.description}</p>}
            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              <label className="text-sm font-semibold">Status
                <select className="field mt-1" value={form.status} onChange={e => update('status', e.target.value)}><option>Pending</option><option>In Progress</option><option>Completed</option></select>
              </label>
              <label className="text-sm font-semibold">Priority
                <select className="field mt-1" value={form.priority} onChange={e => update('priority', e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select>
              </label>
            </div>
            <label className="block text-sm font-semibold mt-4 mb-1">Due date</label>
            <input type="date" className="field" value={form.dueDate} onChange={e => update('dueDate', e.target.value)} />
            {errors.dueDate && <p className="text-xs text-[#b44a4a] mt-1">{errors.dueDate}</p>}
            {user && user.role === 'admin' && (
              <label className="block text-sm font-semibold mt-4 mb-1">Assigned to
                <select className="field mt-1" value={form.assignedTo} onChange={e => update('assignedTo', e.target.value)}><option value="">Unassigned</option>{users.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}</select>
              </label>
            )}
            <label className="block text-sm font-semibold mt-4 mb-1">Attachment (optional)
              <input type="file" accept=".png,.jpg,.jpeg,.pdf,.txt" className="field mt-1" onChange={e => setAttachment(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
            </label>
            {errors.general && <p className="text-sm text-[#b44a4a] mt-4">{errors.general}</p>}
            <div className="flex justify-end gap-3 mt-7">
              <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary">Cancel</button>
              <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save task'}</button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
