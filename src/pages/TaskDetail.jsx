import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [members, setMembers] = useState([]);
  const [question, setQuestion] = useState('');
  const [summary, setSummary] = useState('');
  const [answers, setAnswers] = useState([]);
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [summarising, setSummarising] = useState(false);
  const [asking, setAsking] = useState(false);

  async function load() {
    try {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data.task);
      setSummary(data.task.aiSummary || '');
      setAnswers((data.task.documentAnswers || []).slice().reverse());
    }
    catch (error) { setMessage(error.message); }
  }
  useEffect(() => { load(); }, [id]);
  useEffect(() => {
    if (user && user.role === 'admin') {
      api.get('/users').then(({ data }) => setMembers(data.users.filter(u => u.active && u.role === 'member'))).catch(() => {});
    }
  }, [user]);
  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', { withCredentials: true });
    socket.on('task-updated', updated => {
      if (updated._id === id) load();
    });
    socket.on('task-assigned', updated => {
      if (updated._id === id) load();
    });
    socket.on('task-deleted', deleted => {
      if (deleted._id === id) navigate('/');
    });
    return () => socket.disconnect();
  }, [id, navigate]);

  async function uploadFile(file) {
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    setUploading(true);
    try {
      await api.post(`/tasks/${id}/attachments`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage('Attachment uploaded');
      await load();
    } catch (error) { setMessage(error.message); }
    finally { setUploading(false); }
  }

  function upload(e) {
    const file = e.target.files && e.target.files[0];
    uploadFile(file);
    e.target.value = '';
  }

  function handleDrop(e) {
    e.preventDefault();
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    uploadFile(file);
  }

  async function updateStatus(status) {
    try {
      await api.patch(`/tasks/${id}`, { status });
      setMessage('Status updated');
      await load();
    } catch (error) { setMessage(error.message); }
  }

  async function assignTask(assignedTo) {
    try {
      await api.patch(`/tasks/${id}/assign`, { assignedTo: assignedTo || null });
      setMessage('Assignment updated');
      await load();
    } catch (error) { setMessage(error.message); }
  }

  async function removeAttachment(attachmentId) {
    try { await api.delete(`/tasks/${id}/attachments/${attachmentId}`); await load(); }
    catch (error) { setMessage(error.message); }
  }

  async function downloadAttachment(file) {
    try {
      const { data } = await api.get(file.downloadPath, { responseType: 'blob' });
      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) { setMessage(error.message); }
  }

  async function summarise() {
    setSummarising(true);
    try { const { data } = await api.post(`/ai/tasks/${id}/summarize`); setSummary(data.summary); }
    catch (error) { setMessage(error.message); }
    finally { setSummarising(false); }
  }

  async function ask(e) {
    e.preventDefault();
    setAsking(true);
    try {
      const { data } = await api.post(`/ai/tasks/${id}/ask`, { question });
      setAnswers(old => [{ question, answer: data.answer, sources: data.sources }, ...old]);
      setQuestion('');
    }
    catch (error) { setMessage(error.message); }
    finally { setAsking(false); }
  }

  async function removeTask() {
    try { await api.delete(`/tasks/${id}`); navigate('/'); }
    catch (error) { setMessage(error.message); }
  }

  if (!task) return <Layout><div className="text-muted">Loading task…</div></Layout>;
  const canEdit = user && (user.role === 'admin' || (task.createdBy && task.createdBy._id === user.id) || (task.assignedTo && task.assignedTo._id === user.id));

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => navigate(-1)} className="text-muted">← Back</button>
          <button onClick={() => navigate(`/tasks/${id}/edit`)} className="btn btn-secondary ml-auto">Edit</button>
          {user && user.role === 'admin' && <button onClick={removeTask} className="btn btn-secondary text-[#a34d4d]">Delete</button>}
        </div>
        {message && <div className="card px-4 py-3 mb-4 text-sm">{message}</div>}
        <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5">
          <main className="space-y-5">
            <section className="card p-6">
              <div className="flex justify-between gap-4"><h1 className="text-2xl font-bold">{task.title}</h1><span className="badge bg-[#fff3c9] text-[#86651e]">{task.priority}</span></div>
              <p className="mt-4 text-[#626975] leading-7">{task.description}</p>
              <div className="grid sm:grid-cols-3 gap-3 mt-6 text-sm">
                <div className="border border-line rounded-lg p-3">
                  <div className="text-xs text-muted">Status</div>
                  {canEdit ? (
                    <select className="field mt-1 py-1.5 text-sm" value={task.status} onChange={e => updateStatus(e.target.value)}>
                      <option>Pending</option><option>In Progress</option><option>Completed</option>
                    </select>
                  ) : <div className="font-semibold mt-1">{task.status}</div>}
                </div>
                <div className="border border-line rounded-lg p-3"><div className="text-xs text-muted">Due date</div><div className="font-semibold mt-1">{new Date(task.dueDate).toLocaleDateString()}</div></div>
                <div className="border border-line rounded-lg p-3">
                  <div className="text-xs text-muted">Assigned to</div>
                  {user && user.role === 'admin' ? (
                    <select className="field mt-1 py-1.5 text-sm" value={task.assignedTo ? task.assignedTo._id : ''} onChange={e => assignTask(e.target.value)}>
                      <option value="">Unassigned</option>
                      {members.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
                    </select>
                  ) : <div className="font-semibold mt-1">{task.assignedTo && task.assignedTo.name ? task.assignedTo.name : 'Unassigned'}</div>}
                </div>
              </div>
            </section>
            <section className="card p-6">
              <h2 className="font-bold mb-4">Attachments</h2>
              <div className="space-y-2">
                {task.attachments.map(file => (
                  <div key={file._id} className="flex items-center border border-line rounded-lg px-3 py-2 text-sm">
                    <button onClick={() => downloadAttachment(file)} className="font-semibold hover:underline">{file.name}</button>
                    <span className="text-muted ml-2">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                    {canEdit && <button onClick={() => removeAttachment(file._id)} className="ml-auto text-[#a34d4d]">Remove</button>}
                  </div>
                ))}
                {!task.attachments.length && <p className="text-sm text-muted">No attachments</p>}
              </div>
              <label onDragOver={e => e.preventDefault()} onDrop={handleDrop} className="mt-4 block border-2 border-dashed border-[#dfe3e8] rounded-lg p-6 text-center text-sm text-muted cursor-pointer hover:border-[#b9c0c9]">
                {uploading ? 'Uploading attachment…' : 'Drop PNG, JPG, PDF, or TXT here (max 5 MB)'}
                <input type="file" accept=".png,.jpg,.jpeg,.pdf,.txt" onChange={upload} disabled={uploading} className="hidden" />
              </label>
            </section>
          </main>
          <aside className="space-y-5">
            <section className="card p-5">
              <div className="flex justify-between items-center"><h2 className="font-bold">AI summary</h2><button onClick={summarise} disabled={summarising} className="btn btn-secondary text-sm py-2">{summarising ? 'Summarising…' : 'Summarise'}</button></div>
              <p className="text-sm text-[#626975] mt-4 leading-6">{summary || 'Generate a summary for this task.'}</p>
            </section>
            <section className="card p-5">
              <h2 className="font-bold mb-4">Ask your documents</h2>
              <form onSubmit={ask} className="flex gap-2">
                <input className="field" placeholder="Question" value={question} onChange={e => setQuestion(e.target.value)} required />
                <button disabled={asking} className="btn btn-primary">{asking ? 'Asking…' : 'Ask'}</button>
              </form>
              {answers.length > 0 && (
                <div className="mt-4 space-y-4">
                  {answers.map((entry, idx) => (
                    <div key={entry._id || idx} className="text-sm border-t border-line pt-3 first:border-0 first:pt-0">
                      {entry.question && <p className="font-semibold mb-1">{entry.question}</p>}
                      <p className="leading-6 text-[#626975]">{entry.answer}</p>
                      <p className="text-xs text-muted mt-2">Sources: {(entry.sources || []).join(', ')}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </Layout>
  );
}
