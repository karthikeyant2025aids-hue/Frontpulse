import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { api } from '../services/api';

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('');

  async function load() {
    try { const { data } = await api.get('/users'); setUsers(data.users); } catch (error) { setMessage(error.message); }
  }
  useEffect(() => { load(); }, []);

  async function update(id, changes) {
    try { await api.patch(`/users/${id}`, changes); await load(); }
    catch (error) { setMessage(error.message); }
  }

  return (
    <Layout>
      <h1 className="text-2xl font-bold mb-6">User Management</h1>
      {message && <div className="card px-4 py-3 mb-4 text-sm">{message}</div>}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-line text-muted"><tr><th className="p-4">Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id} className="border-b border-line last:border-0">
                <td className="p-4 font-semibold"><Link to={`/admin/users/${u._id}`} className="hover:underline">{u.name}</Link></td><td>{u.email}</td>
                <td><select className="field py-1.5 max-w-28" value={u.role} onChange={e => update(u._id, { role: e.target.value })}><option value="member">Member</option><option value="admin">Admin</option></select></td>
                <td><span className={`badge ${u.active ? 'bg-[#e8f4e9] text-[#44774a]' : 'bg-[#f1f2f4] text-muted'}`}>{u.active ? 'Active' : 'Inactive'}</span></td>
                <td><button onClick={() => update(u._id, { active: !u.active })} className="btn btn-secondary py-2">{u.active ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
