import React, { useState } from 'react';
import { Lock, Users, ScrollText, Check } from 'lucide-react';
import useAppStore from '@/store/useAppStore';

export default function AdminPanel() {
  const { userEmail, userRole, isGuest } = useAppStore();
  const isAdmin = !isGuest && userRole === 'super_admin';

  const [users, setUsers] = useState(() =>
    isAdmin && userEmail
      ? [
          { id: 1, email: userEmail, name: 'Administrator', role: 'SuperAdmin', status: 'Active', lastActive: 'Just now' },
          { id: 2, email: 'demo@life.app', name: 'Demo Member', role: 'Member', status: 'Active', lastActive: '2 hours ago' },
          { id: 3, email: 'guest@life.app', name: 'Guest User', role: 'Viewer', status: 'Active', lastActive: '1 day ago' }
        ]
      : []
  );

  const [logs, setLogs] = useState(() =>
    isAdmin && userEmail
      ? [
          { id: 101, user: userEmail, action: 'Admin Login', ip: 'Edge Session', timestamp: new Date().toLocaleTimeString() },
          { id: 102, user: userEmail, action: 'Cloudflare D1 Sync', ip: 'Edge Session', timestamp: new Date(Date.now() - 120000).toLocaleTimeString() },
          { id: 103, user: 'demo@life.app', action: 'Added Task "Complete audit"', ip: 'Workspace', timestamp: 'Yesterday 18:42' }
        ]
      : []
  );

  const [activeTab, setActiveTab] = useState('users');
  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Member', password: '' });
  const [message, setMessage] = useState('');

  if (!isAdmin) {
    return (
      <div className="p-8 text-center bg-white dark:bg-gray-800 rounded-2xl shadow border border-black/[0.08] dark:border-white/[0.08]">
        <div className="mb-3 flex justify-center text-red-500"><Lock className="w-10 h-10" /></div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Access Restricted</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Administrator privileges are required to view this workspace section.
        </p>
      </div>
    );
  }

  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!newUser.email || !newUser.name) return;

    const created = {
      id: Date.now(),
      name: newUser.name,
      email: newUser.email.trim().toLowerCase(),
      role: newUser.role,
      status: 'Active',
      lastActive: 'Never'
    };

    setUsers([...users, created]);
    setLogs([
      { id: Date.now(), user: userEmail, action: `Created new user: ${created.email} (${created.role})`, ip: '192.168.1.35', timestamp: new Date().toLocaleTimeString() },
      ...logs
    ]);

    setMessage(`User ${created.name} (${created.email}) created successfully!`);
    setShowCreateModal(false);
    setNewUser({ name: '', email: '', role: 'Member', password: '' });
    setTimeout(() => setMessage(''), 3500);
  };

  const handleRoleChange = (id, newRole) => {
    setUsers(users.map(u => u.id === id ? { ...u, role: newRole } : u));
    setLogs([{ id: Date.now(), user: userEmail, action: `Updated user #${id} role to ${newRole}`, ip: '192.168.1.35', timestamp: new Date().toLocaleTimeString() }, ...logs]);
    setMessage('User role updated successfully');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleStatusToggle = (id) => {
    setUsers(users.map(u => u.id === id ? { ...u, status: u.status === 'Active' ? 'Revoked' : 'Active' } : u));
    setLogs([{ id: Date.now(), user: userEmail, action: `Toggled access status for user #${id}`, ip: '192.168.1.35', timestamp: new Date().toLocaleTimeString() }, ...logs]);
  };

  const handlePasswordReset = (e) => {
    e.preventDefault();
    if (!newPassword || !selectedUser) return;
    setMessage(`Password updated successfully for ${selectedUser.email}`);
    setLogs([{ id: Date.now(), user: userEmail, action: `Reset password for ${selectedUser.email}`, ip: '192.168.1.35', timestamp: new Date().toLocaleTimeString() }, ...logs]);
    setSelectedUser(null);
    setNewPassword('');
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/40 border border-indigo-400/30">SuperAdmin Root</span>
              <span className="text-xs text-indigo-200">Cloudflare D1 Protected</span>
            </div>
            <h1 className="text-2xl font-bold mt-2">Enterprise Administration & RBAC</h1>
            <p className="text-sm text-indigo-200 mt-1">Manage users, permissions, activity streams, and access credentials</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm rounded-xl shadow transition flex items-center gap-2"
            >
              <span>+ Create New User</span>
            </button>
            <div className="text-right hidden md:block">
              <p className="text-xs text-indigo-300">Signed in as</p>
              <p className="text-sm font-semibold truncate max-w-[200px]">{userEmail}</p>
            </div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 mt-6 pt-4 border-t border-indigo-700/50">
          <button
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${activeTab === 'users' ? 'bg-white text-indigo-900 shadow' : 'text-indigo-200 hover:text-white hover:bg-indigo-800/40'}`}
          >
            <Users className="w-4 h-4" />
            <span>User Management & RBAC ({users.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${activeTab === 'logs' ? 'bg-white text-indigo-900 shadow' : 'text-indigo-200 hover:text-white hover:bg-indigo-800/40'}`}
          >
            <ScrollText className="w-4 h-4" />
            <span>Activity & Audit Logs ({logs.length})</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="p-4 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800 rounded-xl text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h3 className="font-semibold text-gray-900 dark:text-white">Active Accounts</h3>
            <button
              onClick={() => setShowCreateModal(true)}
              className="text-xs bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-semibold px-3 py-1.5 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition"
            >
              + Add User
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs uppercase text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Role (RBAC)</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Last Active</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900 dark:text-white">{u.name}</div>
                      <div className="text-xs text-gray-500">{u.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      {u.role === 'SuperAdmin' ? (
                        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">SuperAdmin</span>
                      ) : (
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="text-xs bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1 text-gray-900 dark:text-white focus:outline-none"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Member">Member</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${u.status === 'Active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">{u.lastActive}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => setSelectedUser(u)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-medium hover:underline"
                      >
                        Change Password
                      </button>
                      {u.role !== 'SuperAdmin' && (
                        <button
                          onClick={() => handleStatusToggle(u.id)}
                          className={`text-xs font-medium hover:underline ${u.status === 'Active' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}
                        >
                          {u.status === 'Active' ? 'Revoke Access' : 'Restore Access'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white">Audit & Activity Log Stream</h3>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {logs.map(log => (
              <div key={log.id} className="p-4 px-6 flex items-center justify-between text-sm hover:bg-gray-50 dark:hover:bg-gray-700/20">
                <div>
                  <span className="font-semibold text-gray-900 dark:text-white">{log.action}</span>
                  <div className="text-xs text-gray-500 mt-0.5">By {log.user} • IP: {log.ip}</div>
                </div>
                <span className="text-xs text-gray-400 font-mono">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-gray-700">
            <h3 className="font-bold text-gray-900 dark:text-white text-lg">Create New User</h3>
            <p className="text-xs text-gray-500 mt-1">Assign roles and initial credentials</p>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="e.g. Sarah Connor"
                  className="w-full mt-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="name@company.com"
                  className="w-full mt-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Role (RBAC)</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full mt-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none"
                >
                  <option value="Admin">Admin</option>
                  <option value="Member">Member</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Initial Password</label>
                <input
                  type="password"
                  required
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="Create temporary password"
                  className="w-full mt-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none"
                />
              </div>
              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl text-sm text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl text-sm text-white bg-indigo-600 hover:bg-indigo-700 font-semibold"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-200 dark:border-gray-700">
            <h3 className="font-bold text-gray-900 dark:text-white text-lg">Change Password</h3>
            <p className="text-xs text-gray-500 mt-1">Updating password for <strong>{selectedUser.email}</strong></p>
            <form onSubmit={handlePasswordReset} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full mt-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="flex-1 px-4 py-2 rounded-xl text-sm text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl text-sm text-white bg-indigo-600 hover:bg-indigo-700 font-medium"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
