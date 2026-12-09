import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { statusFilters, statusQueryForFilter } from '../utils/taskFilters';

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [activity, setActivity] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0 });
  const [recentCreated, setRecentCreated] = useState([]);
  const [recentUpdated, setRecentUpdated] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [priority, setPriority] = useState('');
  const [assignedOnly, setAssignedOnly] = useState(false);
  const [sort, setSort] = useState('-createdAt');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();
  const loadRef = useRef(null);

  async function load() {
    setLoading(true);
    try {
      const status = statusQueryForFilter(filter);
      const taskRequest = assignedOnly
        ? api.get('/tasks/assigned')
        : api.get('/tasks', { params: { search: search || undefined, status, priority: priority || undefined, sort } });
      const [tasksResult, activityResult, statsResult] = await Promise.all([
        taskRequest,
        api.get('/tasks/activity/feed'),
        api.get('/tasks/stats')
      ]);
      let nextTasks = tasksResult.data.tasks;
      if (assignedOnly) {
        if (search) nextTasks = nextTasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));
        if (status) nextTasks = nextTasks.filter(t => t.status === status);
        if (priority) nextTasks = nextTasks.filter(t => t.priority === priority);
      }
      setTasks(nextTasks);
      setActivity(activityResult.data.activity);
      setStats(statsResult.data.stats);
      setRecentCreated(statsResult.data.recentCreated);
      setRecentUpdated(statsResult.data.recentUpdated);
      setErrorMessage('');
    } catch (error) { setErrorMessage(error.message || 'Unable to load dashboard'); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadRef.current = load; }, [filter, priority, assignedOnly, search, sort]);
  useEffect(() => {
    const timer = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [filter, priority, assignedOnly, sort, search]);
  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', { withCredentials: true });
    const refresh = () => {
      if (loadRef.current) loadRef.current();
    };
    socket.on('task-updated', refresh);
    socket.on('task-assigned', refresh);
    socket.on('task-deleted', refresh);
    return () => socket.disconnect();
  }, []);

  return (
    <Layout search={search} setSearch={setSearch}>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <button onClick={() => navigate('/tasks/new')} className="btn btn-primary">+ New Task</button>
      </div>
      {errorMessage && <div className="card px-4 py-3 mb-4 text-sm text-[#a34d4d]">{errorMessage}</div>}
      <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-6">
        <section>
          <div id="analytics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {[['Total', stats.total], ['Pending', stats.pending], ['In progress', stats.inProgress], ['Completed', stats.completed]].map(([label, value]) => (
              <div key={label} className="card px-4 py-3"><div className="text-xs text-muted font-semibold">{label}</div><div className="text-xl font-black mt-1">{value}</div></div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-5 border-b border-line pb-3">
            {statusFilters.map(item => <button key={item} onClick={() => setFilter(item)} className={`badge ${filter === item ? 'bg-[#20242c] text-white' : 'bg-white border border-line text-muted'}`}>{item}</button>)}
            <button onClick={() => setAssignedOnly(v => !v)} className={`badge ${assignedOnly ? 'bg-[#20242c] text-white' : 'bg-white border border-line text-muted'}`}>Assigned</button>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted">Priority
                <select value={priority} onChange={event => setPriority(event.target.value)} className="field py-1.5 text-sm">
                  <option value="">All</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-muted">Sort
                <select value={sort} onChange={event => setSort(event.target.value)} className="field py-1.5 text-sm">
                  <option value="-createdAt">Recently created</option>
                  <option value="dueDate">Due date (soonest)</option>
                  <option value="-dueDate">Due date (latest)</option>
                  <option value="priority">Priority (high first)</option>
                  <option value="-priority">Priority (low first)</option>
                </select>
              </label>
            </div>
          </div>
          {loading ? <div className="py-12 text-center text-muted">Loading tasks…</div> : (
            <div className="grid sm:grid-cols-2 2xl:grid-cols-3 gap-4">
              {tasks.map(task => (
                <Link key={task._id} to={`/tasks/${task._id}`} className="card p-4 hover:border-[#cfd4da] transition">
                  <div className="flex justify-between items-start gap-3">
                    <h2 className="font-bold text-[15px]">{task.title}</h2>
                    <span className={`badge ${task.priority === 'High' ? 'bg-[#fee8e8] text-[#9c4545]' : task.priority === 'Medium' ? 'bg-[#fff3c9] text-[#86651e]' : 'bg-[#edf2f7] text-[#5e6875]'}`}>{task.priority}</span>
                  </div>
                  <p className="text-sm text-muted mt-2 line-clamp-2">{task.description}</p>
                  <div className="flex justify-between items-center mt-5 text-xs text-muted">
                    <span>{task.status} · {task.assignedTo && task.assignedTo.name ? task.assignedTo.name : 'Unassigned'}</span>
                    <span>Due {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}</span>
                  </div>
                </Link>
              ))}
              {!tasks.length && <div className="card col-span-full py-12 text-center text-muted">No tasks found</div>}
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            {[['Recently created', recentCreated, 'createdAt'], ['Recently updated', recentUpdated, 'updatedAt']].map(([heading, items, dateField]) => (
              <section key={heading} className="card p-4">
                <h2 className="font-bold mb-3">{heading}</h2>
                <div className="space-y-2">
                  {items.map(task => (
                    <Link key={task._id} to={`/tasks/${task._id}`} className="flex justify-between gap-3 border-b border-line pb-2 last:border-0 text-sm">
                      <span className="font-semibold">{task.title}</span>
                      <span className="text-muted whitespace-nowrap">{new Date(task[dateField]).toLocaleDateString()}</span>
                    </Link>
                  ))}
                  {!items.length && <p className="text-sm text-muted">No recent tasks</p>}
                </div>
              </section>
            ))}
            </div>
        </section>
        <aside className="card h-fit p-4">
          <h2 className="font-bold mb-4">Activity feed</h2>
          <div className="space-y-4">
            {activity.map(item => (
              <div key={item._id} className="text-sm border-b border-line pb-3 last:border-0">
                <div className="font-semibold">{item.action.replaceAll('_', ' ').toLowerCase()}</div>
                <div className="text-xs text-muted mt-1">{item.user && item.user.name ? item.user.name : 'System'} · {new Date(item.createdAt).toLocaleString()}</div>
              </div>
            ))}
            {!activity.length && <div className="text-sm text-muted">No workspace activity yet</div>}
          </div>
        </aside>
      </div>
    </Layout>
  );
}
