import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTasks, createTask, updateTask, deleteTask } from '../api';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import KanbanBoard from '../components/KanbanBoard';
import { CheckSquare, Plus, Edit, Trash2, Loader2, Clock } from 'lucide-react';

const statusColors = {
  TODO: 'bg-gray-100 text-gray-600',
  IN_PROGRESS: 'bg-blue-100 text-blue-600',
  REVIEW: 'bg-purple-100 text-purple-600',
  DONE: 'bg-green-100 text-green-600',
};

const priorityColors = {
  LOW: 'border-l-gray-300',
  MEDIUM: 'border-l-blue-400',
  HIGH: 'border-l-orange-400',
  URGENT: 'border-l-red-500',
};

const emptyForm = { title: '', description: '', status: 'TODO', priority: 'MEDIUM', dueDate: '', assigneeId: '', projectId: '', estimatedHours: '', actualHours: '' };

const Tasks = () => {
  const [view, setView] = useState('list');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', statusFilter],
    queryFn: () => getTasks({ status: statusFilter }),
  });

  const { data: usersData } = useQuery({
    queryKey: ['users'], queryFn: () => import('../api').then(m => m.getUsers()),
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects'], queryFn: () => import('../api').then(m => m.getProjects()),
  });

  const createMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tasks'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateTask(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tasks'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tasks'] }); setDeleteConfirm(null); },
  });

  const tasks = data?.data?.data || [];
  const users = usersData?.data?.data || [];
  const projects = projectsData?.data?.data || [];

  const groupedTasks = {
    TODO: tasks.filter(t => t.status === 'TODO'),
    IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS'),
    REVIEW: tasks.filter(t => t.status === 'REVIEW'),
    DONE: tasks.filter(t => t.status === 'DONE'),
  };

  const openCreate = () => { setEditingTask(null); setForm(emptyForm); setFormErrors({}); setIsModalOpen(true); };
  const openEdit = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'TODO',
      priority: task.priority || 'MEDIUM',
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      assigneeId: task.assigneeId || '',
      projectId: task.projectId || '',
      estimatedHours: task.estimatedHours || '',
      actualHours: task.actualHours || '',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };
  const closeModal = () => { setIsModalOpen(false); setEditingTask(null); setForm(emptyForm); setFormErrors({}); };

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); if (formErrors[e.target.name]) setFormErrors({ ...formErrors, [e.target.name]: null }); };

  const validate = () => {
    const errors = {};
    if (!form.title.trim()) errors.title = 'Task title is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = { ...form };
    if (!payload.dueDate) delete payload.dueDate;
    if (!payload.assigneeId) delete payload.assigneeId;
    if (!payload.projectId) delete payload.projectId;
    // Convert empty strings to undefined for numeric fields
    if (payload.estimatedHours === '' || payload.estimatedHours === null || payload.estimatedHours === undefined) {
      delete payload.estimatedHours;
    } else {
      payload.estimatedHours = parseFloat(payload.estimatedHours);
    }
    if (payload.actualHours === '' || payload.actualHours === null || payload.actualHours === undefined) {
      delete payload.actualHours;
    } else {
      payload.actualHours = parseFloat(payload.actualHours);
    }
    if (editingTask) updateMutation.mutate({ id: editingTask.id, data: payload });
    else createMutation.mutate(payload);
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleTaskMove = (taskId, newStatus) => {
    updateMutation.mutate({ id: taskId, data: { status: newStatus } });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Tasks</h1>
          <p className="text-gray-500">Track and manage your tasks</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button onClick={() => setView('list')} className={`px-3 py-1 rounded text-sm ${view === 'list' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}>List</button>
            <button onClick={() => setView('kanban')} className={`px-3 py-1 rounded text-sm ${view === 'kanban' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}>Kanban</button>
          </div>
          <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700">
            <Plus size={18} /> New Task
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        {['', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'].map((status) => (
          <button key={status} onClick={() => setStatusFilter(status)} className={`px-3 py-1.5 rounded-lg text-sm ${statusFilter === status ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {status || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12">
          <CheckSquare size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 mb-4">No tasks found</p>
          <button onClick={openCreate} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Create your first task</button>
        </div>
      ) : view === 'list' ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Task</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Assignee</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Priority</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Due Date</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Est.</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actual</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-800">{task.title}</p>
                    {task.description && <p className="text-xs text-gray-400">{task.description}</p>}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{task.assignee?.fullName || 'Unassigned'}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[task.status]}`}>{task.status}</span></td>
                  <td className="px-6 py-4 text-sm text-gray-500">{task.priority}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 text-right">{task.estimatedHours != null ? `${task.estimatedHours}h` : '-'}</td>
                  <td className="px-6 py-4 text-sm text-right">
                    {task.actualHours != null ? (
                      <span className={task.estimatedHours && task.actualHours > task.estimatedHours ? 'text-red-500' : 'text-green-600'}>
                        {task.actualHours}h
                      </span>
                    ) : <span className="text-gray-300">-</span>}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(task)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600"><Edit size={16} /></button>
                      <button onClick={() => setDeleteConfirm(task)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="min-h-[500px]">
          <KanbanBoard
            tasks={tasks}
            onTaskMove={handleTaskMove}
            onTaskClick={openEdit}
          />
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingTask ? 'Edit Task' : 'New Task'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Task Title" name="title" value={form.title} onChange={handleChange} placeholder="Enter task title" required error={formErrors.title} />
          <FormField label="Description" name="description" type="textarea" value={form.description} onChange={handleChange} placeholder="Describe the task..." rows={3} />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Status" name="status" type="select" value={form.status} onChange={handleChange}
              options={[{ value: 'TODO', label: 'To Do' }, { value: 'IN_PROGRESS', label: 'In Progress' }, { value: 'REVIEW', label: 'Review' }, { value: 'DONE', label: 'Done' }]} />
            <FormField label="Priority" name="priority" type="select" value={form.priority} onChange={handleChange}
              options={[{ value: 'LOW', label: 'Low' }, { value: 'MEDIUM', label: 'Medium' }, { value: 'HIGH', label: 'High' }, { value: 'URGENT', label: 'Urgent' }]} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Assignee" name="assigneeId" type="select" value={form.assigneeId} onChange={handleChange}
              options={users.map(u => ({ value: u.id, label: u.fullName }))} />
            <FormField label="Project" name="projectId" type="select" value={form.projectId} onChange={handleChange}
              options={projects.map(p => ({ value: p.id, label: p.name }))} />
          </div>
          <FormField label="Due Date" name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Estimated Hours" name="estimatedHours" type="number" value={form.estimatedHours} onChange={handleChange} placeholder="e.g. 4" />
            <FormField label="Actual Hours" name="actualHours" type="number" value={form.actualHours} onChange={handleChange} placeholder="e.g. 3.5" />
          </div>
          {(createMutation.error || updateMutation.error) && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{createMutation.error?.response?.data?.message || updateMutation.error?.response?.data?.message || 'An error occurred'}</div>}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}{editingTask ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Task" size="sm">
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to delete <strong>{deleteConfirm.title}</strong>?</p>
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

export default Tasks;
