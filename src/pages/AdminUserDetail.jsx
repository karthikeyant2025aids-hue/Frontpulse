import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { api } from '../services/api';

export default function AdminUserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function load() {
    try {
      const [userRes, tasksRes] = await Promise.all([api.get(`/users/${id}`), api.get('/tasks')]);
      setUser(userRes.data.user);
      setTasks(userRes.data.tasks);
      setAllTasks(tasksRes.data.tasks.filter(t => !t.assignedTo || t.assignedTo._id !== id));
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message || 'Unable to load user');
    }
  }

  useEffect(() => { load(); }, [id]);

  async function assignTask(e) {
    e.preventDefault();
    if (!selectedTaskId) return;
    try {
      await api.patch(`/tasks/${selectedTaskId}/assign`, { assignedTo: id });
      setSelectedTaskId('');
      setMessage('Task assigned');
      await load();
    } catch (error) {
      setErrorMessage(error.message || 'Unable to assign task');
    }
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate('/admin')} className="text-sm text-muted mb-5">← User management</button>
        {message && <div className="card px-4 py-3 mb-4 text-sm text-[#44774a]">{message}</div>}
        {errorMessage && <div className="card px-4 py-3 mb-4 text-sm text-[#a34d4d]">{errorMessage}</div>}
        {user && (
          <>
            <section className="card p-6 mb-6">
              <h1 className="text-2xl font-bold">{user.name}</h1>
              <p className="text-sm text-muted mt-2">{user.email}</p>
              <div className="flex gap-2 mt-4">
                <span className="badge bg-[#edf2f7] text-[#5e6875] capitalize">{user.role}</span>
                <span className={`badge ${user.active ? 'bg-[#e8f4e9] text-[#44774a]' : 'bg-[#f1f2f4] text-muted'}`}>{user.active ? 'Active' : 'Inactive'}</span>
              </div>
            </section>
            {user.role === 'member' && user.active && (
              <section className="card p-5 mb-6">
                <h2 className="font-bold mb-3">Assign task to {user.name}</h2>
                <form onSubmit={assignTask} className="flex flex-wrap gap-3">
                  <select className="field flex-1 min-w-52" value={selectedTaskId} onChange={e => setSelectedTaskId(e.target.value)} required>
                    <option value="">Select a task</option>
                    {allTasks.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}
                  </select>
                  <button className="btn btn-primary">Assign</button>
                </form>
              </section>
            )}
            <section className="card p-5">
              <h2 className="font-bold mb-4">Tasks assigned to {user.name}</h2>
              <div className="space-y-3">
                {tasks.map(task => (
                  <Link key={task._id} to={`/tasks/${task._id}`} className="block border-b border-line pb-3 last:border-0">
                    <div className="font-semibold">{task.title}</div>
                    <div className="text-sm text-muted mt-1">{task.status} · {task.priority} · Due {new Date(task.dueDate).toLocaleDateString()}</div>
                  </Link>
                ))}
                {!tasks.length && <p className="text-sm text-muted">No tasks assigned to this user</p>}
              </div>
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}
