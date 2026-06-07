import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRoles, getPermissions, createRole, updateRole, deleteRole } from '../api';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import { Shield, Plus, Edit, Trash2, Loader2 } from 'lucide-react';

const emptyForm = { name: '', description: '', permissionIds: [] };

const Roles = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const queryClient = useQueryClient();

  const { data: rolesData, isLoading: loadingRoles } = useQuery({ queryKey: ['roles'], queryFn: getRoles });
  const { data: permissionsData } = useQuery({ queryKey: ['permissions'], queryFn: getPermissions });

  const createMutation = useMutation({
    mutationFn: createRole,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['roles'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateRole(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['roles'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRole,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['roles'] }); setDeleteConfirm(null); },
  });

  const roles = rolesData?.data?.data || [];
  const permissions = permissionsData?.data?.data || [];

  const groupedPermissions = permissions.reduce((acc, p) => {
    const module = p.name.split('.')[0];
    if (!acc[module]) acc[module] = [];
    acc[module].push(p);
    return acc;
  }, {});

  const openCreate = () => { setEditingRole(null); setForm(emptyForm); setFormErrors({}); setIsModalOpen(true); };
  const openEdit = (role) => {
    setEditingRole(role);
    setForm({ name: role.name || '', description: role.description || '', permissionIds: role.permissions?.map(p => p.id) || [] });
    setFormErrors({});
    setIsModalOpen(true);
  };
  const closeModal = () => { setIsModalOpen(false); setEditingRole(null); setForm(emptyForm); setFormErrors({}); };

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); if (formErrors[e.target.name]) setFormErrors({ ...formErrors, [e.target.name]: null }); };

  const togglePermission = (permId) => {
    setForm(prev => ({
      ...prev,
      permissionIds: prev.permissionIds.includes(permId)
        ? prev.permissionIds.filter(id => id !== permId)
        : [...prev.permissionIds, permId],
    }));
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Role name is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (editingRole) updateMutation.mutate({ id: editingRole.id, data: form });
    else createMutation.mutate(form);
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Roles & Permissions</h1>
          <p className="text-gray-500">Manage access control for your organization</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700">
          <Plus size={18} /> New Role
        </button>
      </div>

      {loadingRoles ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : roles.length === 0 ? (
        <div className="text-center py-12">
          <Shield size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 mb-4">No roles found</p>
          <button onClick={openCreate} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Create your first role</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role) => (
            <div key={role.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg"><Shield size={20} className="text-purple-600" /></div>
                  <div>
                    <h3 className="font-semibold text-gray-800">{role.name}</h3>
                    <p className="text-xs text-gray-400">{role._count?.users || 0} users</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(role)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600"><Edit size={16} /></button>
                  <button onClick={() => setDeleteConfirm(role)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {role.permissions?.slice(0, 6).map((p) => (
                  <span key={p.id} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{p.name}</span>
                ))}
                {role.permissions?.length > 6 && (
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-400 rounded text-xs">+{role.permissions.length - 6} more</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Permission Matrix */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Permission Matrix</h2>
        <div className="space-y-6">
          {Object.entries(groupedPermissions).map(([module, perms]) => (
            <div key={module}>
              <h3 className="text-sm font-medium text-gray-500 uppercase mb-2">{module}</h3>
              <div className="flex flex-wrap gap-2">
                {perms.map((p) => (
                  <span key={p.id} className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-sm">{p.name}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingRole ? 'Edit Role' : 'New Role'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Role Name" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Project Manager" required error={formErrors.name} />
          <FormField label="Description" name="description" type="textarea" value={form.description} onChange={handleChange} placeholder="Describe the role..." rows={2} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
            <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-3 space-y-3">
              {Object.entries(groupedPermissions).map(([module, perms]) => (
                <div key={module}>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">{module}</h4>
                  <div className="flex flex-wrap gap-2">
                    {perms.map((p) => (
                      <button key={p.id} type="button" onClick={() => togglePermission(p.id)}
                        className={`px-2 py-1 rounded text-xs font-medium transition-colors ${form.permissionIds.includes(p.id) ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {(createMutation.error || updateMutation.error) && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{createMutation.error?.response?.data?.message || updateMutation.error?.response?.data?.message || 'An error occurred'}</div>}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}{editingRole ? 'Update Role' : 'Create Role'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Role" size="sm">
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to delete <strong>{deleteConfirm.name}</strong>?</p>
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

export default Roles;
