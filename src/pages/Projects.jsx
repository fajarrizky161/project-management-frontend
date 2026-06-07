import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getProjects, createProject, updateProject, deleteProject, getWorkflows } from '../api';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import { Plus, Search, FolderGit2, Calendar, User, Edit, Trash2, Eye, Loader2, Workflow } from 'lucide-react';
import WorkflowStepper from '../components/workflow/WorkflowStepper';

const statusColors = {
  DRAFT: 'bg-gray-100 text-gray-600',
  ACTIVE: 'bg-green-100 text-green-600',
  ON_HOLD: 'bg-amber-100 text-amber-600',
  COMPLETED: 'bg-blue-100 text-blue-600',
  CANCELLED: 'bg-red-100 text-red-600',
};

const priorityColors = {
  LOW: 'bg-gray-100 text-gray-500',
  MEDIUM: 'bg-blue-100 text-blue-500',
  HIGH: 'bg-orange-100 text-orange-500',
  URGENT: 'bg-red-100 text-red-500',
};

const emptyForm = { name: '', code: '', description: '', status: 'DRAFT', priority: 'MEDIUM', startDate: '', dueDate: '', workflowTemplateId: '' };

const Projects = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['projects', search, statusFilter],
    queryFn: () => getProjects({ search, status: statusFilter }),
  });

  const { data: workflowsData } = useQuery({
    queryKey: 'workflows',
    queryFn: getWorkflows,
  });
  const workflows = workflowsData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: createProject,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateProject(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['projects'] }); setDeleteConfirm(null); },
  });

  const projects = data?.data?.data || [];

  const openCreate = () => {
    setEditingProject(null);
    setForm(emptyForm);
    setFormErrors({});
    setIsModalOpen(true);
  };

  const openEdit = (project) => {
    setEditingProject(project);
    setForm({
      name: project.name || '',
      code: project.code || '',
      description: project.description || '',
      status: project.status || 'DRAFT',
      priority: project.priority || 'MEDIUM',
      startDate: project.startDate ? project.startDate.split('T')[0] : '',
      dueDate: project.dueDate ? project.dueDate.split('T')[0] : '',
      workflowTemplateId: project.workflowTemplateId || '',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const openDetail = (project) => {
    setViewingProject(project);
    setIsDetailOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProject(null);
    setForm(emptyForm);
    setFormErrors({});
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (formErrors[e.target.name]) {
      setFormErrors({ ...formErrors, [e.target.name]: null });
    }
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Project name is required';
    if (!form.code.trim()) errors.code = 'Project code is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = { ...form };
    if (!payload.startDate) delete payload.startDate;
    if (!payload.dueDate) delete payload.dueDate;
    if (!payload.workflowTemplateId) delete payload.workflowTemplateId;
    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // ─── Project Detail Modal with Tabs ───
  const ProjectDetailModal = ({ project, onClose, onEdit }) => {
    const [activeTab, setActiveTab] = useState('info');
    const [stepperKey, setStepperKey] = useState(0);

    return (
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 bg-black/40 overflow-y-auto">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl mx-4 mb-10 overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg"><FolderGit2 size={20} className="text-blue-600" /></div>
              <div>
                <h2 className="text-lg font-semibold text-gray-800">{project.name}</h2>
                <p className="text-xs text-gray-400">{project.code}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 text-xl">&times;</button>
          </div>

          {/* Tabs */}
          <div className="px-6 pt-3 flex gap-1 border-b border-gray-100">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'info' ? 'bg-gray-100 text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <FolderGit2 size={14} className="inline mr-1.5" /> Info
            </button>
            <button
              onClick={() => setActiveTab('workflow')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'workflow' ? 'bg-gray-100 text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <Workflow size={14} className="inline mr-1.5" /> Workflow
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'info' && (
              <div className="space-y-4">
                {project.description && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-1">Description</h4>
                    <p className="text-sm text-gray-700">{project.description}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div><h4 className="text-sm font-medium text-gray-500 mb-1">Owner</h4><p className="text-sm text-gray-700">{project.owner?.fullName || 'Unknown'}</p></div>
                  <div><h4 className="text-sm font-medium text-gray-500 mb-1">Priority</h4><span className={`px-2 py-0.5 rounded text-xs ${priorityColors[project.priority]}`}>{project.priority}</span></div>
                  <div><h4 className="text-sm font-medium text-gray-500 mb-1">Start Date</h4><p className="text-sm text-gray-700">{project.startDate ? new Date(project.startDate).toLocaleDateString() : '-'}</p></div>
                  <div><h4 className="text-sm font-medium text-gray-500 mb-1">Due Date</h4><p className="text-sm text-gray-700">{project.dueDate ? new Date(project.dueDate).toLocaleDateString() : '-'}</p></div>
                  <div><h4 className="text-sm font-medium text-gray-500 mb-1">Workflow Template</h4><p className="text-sm text-gray-700">{project.workflowTemplate?.name || 'None'}</p></div>
                  <div><h4 className="text-sm font-medium text-gray-500 mb-1">Status</h4><span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[project.status]}`}>{project.status}</span></div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button onClick={onEdit} className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 text-sm font-medium flex items-center gap-2">
                    <Edit size={16} /> Edit
                  </button>
                </div>
              </div>
            )}
            {activeTab === 'workflow' && (
              <WorkflowStepper
                key={stepperKey}
                projectId={project.id}
                onComplete={() => setStepperKey(k => k + 1)}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Projects</h1>
          <p className="text-gray-500">Manage and track all your projects</p>
        </div>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
          <Plus size={18} /> New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
          <option value="">All Status</option>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-12">
          <FolderGit2 size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-400 mb-4">No projects found</p>
          <button onClick={openCreate} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Create your first project</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <div key={project.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-800 truncate">{project.name}</h3>
                  <p className="text-sm text-gray-400">{project.code}</p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ml-2 shrink-0 ${statusColors[project.status]}`}>
                  {project.status}
                </span>
              </div>
              {project.description && (
                <p className="text-sm text-gray-500 mb-3 line-clamp-2">{project.description}</p>
              )}
              <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
                <div className="flex items-center gap-1">
                  <User size={14} />
                  <span>{project.owner?.fullName || 'Unknown'}</span>
                </div>
                <span className={`px-2 py-0.5 rounded ${priorityColors[project.priority]}`}>
                  {project.priority}
                </span>
              </div>
              {project.workflowTemplate && (
                <div className="flex items-center gap-1 text-xs text-blue-500 mb-2 bg-blue-50 px-2 py-1 rounded">
                  <Workflow size={12} />
                  <span>{project.workflowTemplate.name}</span>
                  <span className="text-blue-300 ml-auto">{project._count?.instances || 0} instance(s)</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                {project.dueDate && (
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <Calendar size={14} />
                    <span>Due: {new Date(project.dueDate).toLocaleDateString()}</span>
                  </div>
                )}
                <div className="flex items-center gap-1 ml-auto">
                  <button onClick={() => openDetail(project)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600" title="View"><Eye size={16} /></button>
                  <button onClick={() => openEdit(project)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600" title="Edit"><Edit size={16} /></button>
                  <button onClick={() => setDeleteConfirm(project)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingProject ? 'Edit Project' : 'New Project'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Project Name" name="name" value={form.name} onChange={handleChange} placeholder="Enter project name" required error={formErrors.name} />
            <FormField label="Project Code" name="code" value={form.code} onChange={handleChange} placeholder="e.g. PROJ-001" required error={formErrors.code} />
          </div>
          <FormField label="Description" name="description" type="textarea" value={form.description} onChange={handleChange} placeholder="Describe the project..." rows={3} />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Status" name="status" type="select" value={form.status} onChange={handleChange}
              options={[{ value: 'DRAFT', label: 'Draft' }, { value: 'ACTIVE', label: 'Active' }, { value: 'ON_HOLD', label: 'On Hold' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'CANCELLED', label: 'Cancelled' }]} />
            <FormField label="Priority" name="priority" type="select" value={form.priority} onChange={handleChange}
              options={[{ value: 'LOW', label: 'Low' }, { value: 'MEDIUM', label: 'Medium' }, { value: 'HIGH', label: 'High' }, { value: 'URGENT', label: 'Urgent' }]} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Start Date" name="startDate" type="date" value={form.startDate} onChange={handleChange} />
            <FormField label="Due Date" name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
          </div>
          <FormField label="Workflow Template" name="workflowTemplateId" type="select" value={form.workflowTemplateId} onChange={handleChange}
            options={workflows.map(w => ({ value: w.id, label: w.name }))}
            placeholder="Select a workflow template (optional)" />
          {(createMutation.error || updateMutation.error) && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {createMutation.error?.response?.data?.message || updateMutation.error?.response?.data?.message || 'An error occurred'}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {editingProject ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal with Tabs */}
      {isDetailOpen && viewingProject && (
        <ProjectDetailModal
          project={viewingProject}
          onClose={() => { setIsDetailOpen(false); setViewingProject(null); }}
          onEdit={() => { setIsDetailOpen(false); openEdit(viewingProject); }}
        />
      )}

      {/* Delete Confirmation */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Project" size="sm">
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
              <button onClick={() => deleteMutation.mutate(deleteConfirm.id)} disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
                {deleteMutation.isPending && <Loader2 size={16} className="animate-spin" />} Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Projects;
