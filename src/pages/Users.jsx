import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUsers, createUser, updateUser, deleteUser } from '../api';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import { Plus, Search, UsersIcon, Mail, Edit, Trash2, Loader2, Briefcase } from 'lucide-react';

const emptyForm = { fullName: '', email: '', password: '', phone: '', roleId: '', departmentId: '', jobTitle: '', managerId: '', status: 'ACTIVE' };

const Users = () => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => getUsers({ search }),
  });

  const { data: rolesData } = useQuery({
    queryKey: ['roles'], queryFn: () => import('../api').then(m => m.getRoles()),
  });

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateUser(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); setDeleteConfirm(null); },
  });

  const users = data?.data?.data || [];
  const roles = rolesData?.data?.data || [];

  const openCreate = () => { setEditingUser(null); setForm(emptyForm); setFormErrors({}); setIsModalOpen(true); };
  const openEdit = (user) => {
    setEditingUser(user);
    setForm({ fullName: user.fullName || '', email: user.email || '', password: '', phone: user.phone || '', roleId: user.roleId || '', departmentId: user.departmentId || '', jobTitle: user.jobTitle || '', managerId: user.managerId || '', status: user.status || 'ACTIVE' });
    setFormErrors({});
    setIsModalOpen(true);
  };
  const closeModal = () => { setIsModalOpen(false); setEditingUser(null); setForm(emptyForm); setFormErrors({}); };

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); if (formErrors[e.target.name]) setFormErrors({ ...formErrors, [e.target.name]: null }); };

  const validate = () => {
    const errors = {};
    if (!form.fullName.trim()) errors.fullName = 'Full name is required';
    if (!form.email.trim()) errors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errors.email = 'Invalid email format';
    if (!editingUser && !form.password.trim()) errors.password = 'Password is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = { ...form };
    if (!payload.password) delete payload.password;
    if (!payload.roleId) delete payload.roleId;
    if (!payload.departmentId) delete payload.departmentId;
    if (editingUser) updateMutation.mutate({ id: editingUser.id, data: payload });
    else createMutation.mutate(payload);
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Users</h1>
          <p className="text-gray-500">Manage team members and their roles</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700">
          <Plus size={18} /> Add User
        </button>
      </div>

      <div className="relative max-w-md">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : users.length === 0 ? (
        <div className="text-center py-12">
          <UsersIcon size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 mb-4">No users found</p>
          <button onClick={openCreate} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Add your first user</button>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">User</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Job Title</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Role</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Manager</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">{user.fullName?.charAt(0) || 'U'}</div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">{user.fullName}</p>
                        <p className="text-xs text-gray-400 flex items-center gap-1"><Mail size={12} /> {user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{user.jobTitle || '-'}</td>
                  <td className="px-6 py-4"><span className="px-2 py-1 bg-purple-100 text-purple-600 rounded text-xs font-medium">{user.role?.name || 'No Role'}</span></td>
                  <td className="px-6 py-4 text-sm text-gray-500">{user.manager?.fullName || '-'}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-medium ${user.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>{user.status}</span></td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(user)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600"><Edit size={16} /></button>
                      <button onClick={() => setDeleteConfirm(user)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingUser ? 'Edit User' : 'Add User'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Full Name" name="fullName" value={form.fullName} onChange={handleChange} placeholder="John Doe" required error={formErrors.fullName} />
            <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="john@example.com" required error={formErrors.email} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={editingUser ? 'Password (leave blank to keep current)' : 'Password'} name="password" type="password" value={form.password} onChange={handleChange} placeholder="••••••••" error={formErrors.password} required={!editingUser} />
            <FormField label="Phone" name="phone" value={form.phone} onChange={handleChange} placeholder="+1 234 567 890" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Job Title" name="jobTitle" value={form.jobTitle} onChange={handleChange} placeholder="e.g. Senior Developer" />
            <FormField label="Manager" name="managerId" type="select" value={form.managerId} onChange={handleChange}
              options={users.filter(u => u.id !== editingUser?.id).map(u => ({ value: u.id, label: u.fullName }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Role" name="roleId" type="select" value={form.roleId} onChange={handleChange} options={roles.map(r => ({ value: r.id, label: r.name }))} />
            <FormField label="Status" name="status" type="select" value={form.status} onChange={handleChange} options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }]} />
          </div>
          {(createMutation.error || updateMutation.error) && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{createMutation.error?.response?.data?.message || updateMutation.error?.response?.data?.message || 'An error occurred'}</div>}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}{editingUser ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete User" size="sm">
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to delete <strong>{deleteConfirm.fullName}</strong>?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
              <button onClick={() => deleteMutation.mutate(deleteConfirm.id)} disabled={deleteMutation.isPending} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
                {deleteMutation.isPending && <Loader2 size={16} className="animate-spin" />} Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Users;
