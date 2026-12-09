import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  return (
    <Layout>
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold mb-6">User Profile</h1>
        <div className="card p-6">
          <div className="w-16 h-16 rounded-full bg-[#20242c] text-white grid place-items-center text-2xl font-bold mb-5">{user && user.name ? user.name.charAt(0).toUpperCase() : ''}</div>
          <div className="grid gap-4 text-sm"><div><div className="text-muted">Name</div><div className="font-semibold mt-1">{user ? user.name : ''}</div></div><div><div className="text-muted">Email</div><div className="font-semibold mt-1">{user ? user.email : ''}</div></div><div><div className="text-muted">Role</div><div className="font-semibold mt-1 capitalize">{user ? user.role : ''}</div></div></div>
        </div>
      </div>
    </Layout>
  );
}
