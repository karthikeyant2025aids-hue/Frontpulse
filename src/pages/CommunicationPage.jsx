import { useEffect, useRef, useState } from 'react';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

function getId(value) {
  if (value && typeof value === 'object') value = value.id ?? value._id;
  return value == null ? '' : String(value);
}

export default function CommunicationPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [recipient, setRecipient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [onlineUsers, setOnlineUsers] = useState(() => new Set());
  const recipientRef = useRef(null);
  recipientRef.current = recipient;

  useEffect(() => {
    Promise.all([api.get('/notifications'), api.get('/users/contacts')])
      .then(([notificationResult, userResult]) => {
        setNotifications(notificationResult.data.notifications);
        setUsers(userResult.data.users);
        setErrorMessage('');
      })
      .catch(error => setErrorMessage(error.message || 'Unable to load communications'));
  }, [user]);

  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', { withCredentials: true });
    socket.on('chat-message', message => {
      const current = recipientRef.current;
      if (current && (getId(message.sender) === getId(current) || getId(message.recipient) === getId(current))) setMessages(old => [...old, message]);
    });
    socket.on('presence-list', userIds => setOnlineUsers(new Set(userIds)));
    socket.on('task-updated', task => setNotifications(old => [{ _id: Date.now(), type: 'TASK_UPDATED', message: `Updated: ${task.title}`, read: false }, ...old]));
    socket.on('presence', ({ userId, online }) => setOnlineUsers(current => {
      const next = new Set(current);
      if (online) next.add(userId);
      else next.delete(userId);
      return next;
    }));
    socket.on('task-assigned', task => setNotifications(old => [{ _id: Date.now(), type: 'TASK_ASSIGNED', message: `Assigned: ${task.title}`, read: false }, ...old]));
    return () => socket.disconnect();
  }, []);

  async function choose(person) {
    setRecipient(person);
    setMessages([]);
    try { const { data } = await api.get(`/chat/${person._id}`); setMessages(data.messages); setErrorMessage(''); }
    catch (error) { setErrorMessage(error.message || 'Unable to load conversation'); }
  }

  async function send(e) {
    e.preventDefault();
    if (!recipient || !body.trim()) return;
    try {
      const { data } = await api.post(`/chat/${recipient._id}`, { body });
      setMessages(old => [...old, data.message]);
      setBody('');
      setErrorMessage('');
    } catch (error) { setErrorMessage(error.message || 'Unable to send message'); }
  }

  async function readAll() {
    await api.patch('/notifications/read-all').catch(() => {});
    setNotifications(old => old.map(n => ({ ...n, read: true })));
    window.dispatchEvent(new Event('notifications-read'));
  }

  return (
    <Layout>
      <h1 className="text-2xl font-bold mb-6">Notifications and Chat</h1>
      {errorMessage && <div className="card px-4 py-3 mb-4 text-sm text-[#a34d4d]">{errorMessage}</div>}
      <div className="grid lg:grid-cols-[280px_minmax(0,1fr)_300px] gap-5">
        <aside className="card p-3">
          <h2 className="font-bold px-2 py-2">People</h2>
          {users.map(person => <button key={person._id} onClick={() => choose(person)} className={`w-full text-left px-3 py-2.5 rounded-lg ${recipient && recipient._id === person._id ? 'bg-[#f0f1f2]' : ''}`}><span className={`inline-block w-2 h-2 rounded-full mr-2 ${onlineUsers.has(person._id) ? 'bg-[#4b9b61]' : 'bg-[#c6cbd1]'}`} />{person.name}<div className="text-xs text-muted ml-4">{onlineUsers.has(person._id) ? 'Online' : 'Offline'}</div></button>)}
          {!users.length && <p className="px-3 py-2 text-sm text-muted">No other users available</p>}
        </aside>
        <section className="card h-[520px] flex flex-col overflow-hidden">
          <div className="border-b border-line bg-white px-5 py-4">
            <div className="font-bold">{recipient && recipient.name ? recipient.name : 'Select a person'}</div>
            {recipient && <div className="mt-1 text-xs text-muted">{onlineUsers.has(recipient._id) ? 'Online' : 'Offline'}</div>}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-[#efeae2] p-5">
            <div className="flex flex-col gap-2">
              {!messages.length && recipient && <p className="self-center rounded-lg bg-white/80 px-3 py-2 text-sm text-muted">No messages yet. Send a message to start chatting.</p>}
              {messages.map(m => {
                const isOwnMessage = getId(m.recipient) === getId(recipient);
                return (
                  <div key={m._id} className={`flex w-full ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[75%] ${isOwnMessage ? 'rounded-br-md bg-[#d9fdd3]' : 'rounded-bl-md bg-white'}`}>
                      <div>{m.body}</div>
                      {m.createdAt && <div className="mt-1 text-right text-[10px] text-muted">{new Date(m.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-line bg-white p-3"><input className="field" value={body} onChange={e => setBody(e.target.value)} placeholder="Write a message…" /><button className="btn btn-primary">Send</button></form>
        </section>
        <aside className="card p-4 h-fit">
          <div className="flex justify-between"><h2 className="font-bold">Notifications</h2><button onClick={readAll} className="text-xs text-muted">Mark all read</button></div>
          <div className="mt-4 space-y-3">{notifications.map(n => <div key={n._id} className="border-b border-line pb-3 text-sm last:border-0">{n.message}</div>)}</div>
        </aside>
      </div>
    </Layout>
  );
}
