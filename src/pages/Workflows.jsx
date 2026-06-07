import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getWorkflows, createWorkflow, updateWorkflow, deleteWorkflow, getWorkflowInstances, createWorkflowInstance, advanceStep, rejectStep, getWorkflow } from '../api';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import FormSchemaEditor from '../components/FormSchemaEditor';
import DynamicForm from '../components/DynamicForm';
import WorkflowDesigner from '../components/workflow/WorkflowDesigner';
import { Plus, Workflow, ArrowRight, Play, Edit, Trash2, Eye, Loader2, CheckCircle2, XCircle, Clock, ChevronRight, CheckSquare, Settings, PenTool } from 'lucide-react';

const statusColors = {
  CREATED: 'bg-gray-100 text-gray-600',
  IN_PROGRESS: 'bg-blue-100 text-blue-600',
  WAITING_APPROVAL: 'bg-amber-100 text-amber-600',
  REJECTED: 'bg-red-100 text-red-600',
  COMPLETED: 'bg-green-100 text-green-600',
};

const stepTypeColors = {
  START: '#3b82f6', FORM: '#8b5cf6', APPROVAL: '#f59e0b',
  CONDITION: '#06b6d4', NOTIFICATION: '#ec4899', FINISH: '#6b7280',
};

const emptyStep = () => ({ name: '', description: '', type: 'FORM', color: '#8b5cf6', sla: '', formSchema: [] });
const emptyWorkflow = { name: '', description: '', steps: [] };

const Workflows = () => {
  const [activeTab, setActiveTab] = useState('templates');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isInstanceModalOpen, setIsInstanceModalOpen] = useState(false);
  const [isInstanceDetailOpen, setIsInstanceDetailOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState(null);
  const [viewingWorkflow, setViewingWorkflow] = useState(null);
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [viewingInstance, setViewingInstance] = useState(null);
  const [form, setForm] = useState(emptyWorkflow);
  const [formErrors, setFormErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [instanceForm, setInstanceForm] = useState({ title: '', projectId: '' });
  const [stepForm, setStepForm] = useState(emptyStep());
  const [showStepForm, setShowStepForm] = useState(false);
  const [editingStepIndex, setEditingStepIndex] = useState(null);
  const [stepFormData, setStepFormData] = useState({});
  const [designerMode, setDesignerMode] = useState(false);
  const [designerWorkflow, setDesignerWorkflow] = useState(null);

  const queryClient = useQueryClient();

  const { data: workflowsData, isLoading: loadingWorkflows } = useQuery({
    queryKey: ['workflows'], queryFn: getWorkflows, enabled: activeTab === 'templates',
  });

  const { data: instancesData, isLoading: loadingInstances } = useQuery({
    queryKey: ['workflow-instances'], queryFn: () => getWorkflowInstances(), enabled: activeTab === 'instances',
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects'], queryFn: () => import('../api').then(m => m.getProjects()),
  });

  const createMutation = useMutation({
    mutationFn: createWorkflow,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['workflows'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateWorkflow(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['workflows'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWorkflow,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['workflows'] }); setDeleteConfirm(null); },
  });

  const createInstanceMutation = useMutation({
    mutationFn: ({ id, data }) => createWorkflowInstance(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['workflow-instances'] }); setIsInstanceModalOpen(false); setInstanceForm({ title: '', projectId: '' }); },
  });

  const advanceMutation = useMutation({
    mutationFn: ({ instanceId, stepId, data }) => advanceStep(instanceId, stepId, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['workflow-instances'] }); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ instanceId, stepId }) => rejectStep(instanceId, stepId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['workflow-instances'] }); },
  });

  const workflows = workflowsData?.data?.data || [];
  const instances = instancesData?.data?.data || [];
  const projects = projectsData?.data?.data || [];

  const openCreate = () => { setEditingWorkflow(null); setForm({ ...emptyWorkflow, steps: [] }); setFormErrors({}); setIsModalOpen(true); };
  const openEdit = (workflow) => {
    setEditingWorkflow(workflow);
    setForm({
      name: workflow.name || '',
      description: workflow.description || '',
      steps: workflow.steps ? workflow.steps.map(s => ({
        ...s,
        formSchema: s.formSchema || [],
        sla: s.sla || '',
      })) : []
    });
    setFormErrors({}); setIsModalOpen(true);
  };
  const openDetail = (workflow) => { setViewingWorkflow(workflow); setIsDetailOpen(true); };
  const closeModal = () => {
    setIsModalOpen(false); setEditingWorkflow(null); setForm(emptyWorkflow);
    setFormErrors({}); setShowStepForm(false); setStepForm(emptyStep());
    setEditingStepIndex(null);
  };

  const addStep = () => {
    if (!stepForm.name.trim()) return;
    const newStep = { ...stepForm, id: `temp-${Date.now()}`, order: form.steps.length };
    setForm({ ...form, steps: [...form.steps, newStep] });
    setStepForm(emptyStep()); setShowStepForm(false);
  };

  const updateStep = () => {
    if (!stepForm.name.trim()) return;
    const updated = [...form.steps];
    updated[editingStepIndex] = { ...stepForm, id: form.steps[editingStepIndex].id };
    setForm({ ...form, steps: updated });
    setStepForm(emptyStep()); setShowStepForm(false); setEditingStepIndex(null);
  };

  const startEditStep = (index) => {
    setStepForm({ ...form.steps[index] });
    setEditingStepIndex(index);
    setShowStepForm(true);
  };

  const removeStep = (index) => { setForm({ ...form, steps: form.steps.filter((_, i) => i !== index) }); };
  const moveStep = (index, direction) => {
    const newSteps = [...form.steps];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSteps.length) return;
    [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]];
    setForm({ ...form, steps: newSteps });
  };

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); if (formErrors[e.target.name]) setFormErrors({ ...formErrors, [e.target.name]: null }); };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Workflow name is required';
    if (form.steps.length === 0) errors.steps = 'At least one step is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = {
      ...form,
      steps: form.steps.map((s, i) => ({
        id: s.id || undefined,
        name: s.name,
        description: s.description,
        type: s.type,
        color: s.color,
        sla: s.sla ? parseInt(s.sla) : null,
        order: i,
        formSchema: s.formSchema && s.formSchema.length > 0 ? s.formSchema : null,
      }))
    };
    if (editingWorkflow) updateMutation.mutate({ id: editingWorkflow.id, data: payload });
    else createMutation.mutate(payload);
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const openCreateInstance = (workflow) => { setSelectedWorkflow(workflow); setInstanceForm({ title: '', projectId: '' }); setIsInstanceModalOpen(true); };
  const openInstanceDetail = (instance) => { setViewingInstance(instance); setStepFormData({}); setIsInstanceDetailOpen(true); };
  const handleAdvanceStep = (instanceId, stepId, formData) => {
    advanceMutation.mutate({ instanceId, stepId, data: { formData } });
  };
  const handleRejectStep = (instanceId, stepId) => { if (confirm('Are you sure you want to reject this step?')) rejectMutation.mutate({ instanceId, stepId }); };

  // ─── Designer mode ───
  const openDesigner = (workflow = null) => {
    if (workflow) {
      setDesignerWorkflow(workflow);
    } else {
      setDesignerWorkflow({ name: '', description: '', steps: [] });
    }
    setDesignerMode(true);
  };

  const closeDesigner = () => {
    setDesignerMode(false);
    setDesignerWorkflow(null);
  };

  const handleDesignerSave = (payload) => {
    if (designerWorkflow?.id) {
      updateMutation.mutate(
        { id: designerWorkflow.id, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['workflows'] });
            closeDesigner();
          },
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['workflows'] });
          closeDesigner();
        },
      });
    }
  };

  // ─── Render designer fullscreen ───
  if (designerMode) {
    return (
      <WorkflowDesigner
        workflow={designerWorkflow}
        onSave={handleDesignerSave}
        onCancel={closeDesigner}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Workflows</h1>
          <p className="text-gray-500">Design and manage business processes</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => openDesigner()} className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-purple-700 transition-colors">
            <PenTool size={18} /> Design New
          </button>
          <button onClick={openCreate} className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 transition-colors">
            <Plus size={18} /> Quick Create
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-gray-200">
        <button onClick={() => setActiveTab('templates')} className={`pb-3 px-1 font-medium ${activeTab === 'templates' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Workflow Templates</button>
        <button onClick={() => setActiveTab('instances')} className={`pb-3 px-1 font-medium ${activeTab === 'instances' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Running Instances</button>
      </div>

      {/* ===== TEMPLATES TAB ===== */}
      {activeTab === 'templates' && (
        <>
          {loadingWorkflows ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : workflows.length === 0 ? (
            <div className="text-center py-12">
              <Workflow size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-400 mb-4">No workflows yet. Create your first workflow!</p>
              <button onClick={openCreate} className="text-purple-600 hover:text-purple-800 text-sm font-medium">Create your first workflow</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {workflows.map((workflow) => (
                <div key={workflow.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800 truncate">{workflow.name}</h3>
                      <p className="text-sm text-gray-400">{workflow._count?.instances || 0} instances · {workflow.steps?.length || 0} steps</p>
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <button onClick={() => openDesigner(workflow)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-purple-600" title="Design"><PenTool size={16} /></button>
                      <button onClick={() => openDetail(workflow)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600" title="View"><Eye size={16} /></button>
                      <button onClick={() => openEdit(workflow)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600" title="Edit"><Edit size={16} /></button>
                      <button onClick={() => setDeleteConfirm(workflow)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  {workflow.description && <p className="text-sm text-gray-500 mb-3 line-clamp-2">{workflow.description}</p>}
                  <div className="flex items-center gap-1 flex-wrap mb-3">
                    {workflow.steps?.slice(0, 4).map((step, i) => (
                      <React.Fragment key={step.id}>
                        <span className="px-2 py-1 rounded text-xs font-medium" style={{ backgroundColor: (step.color || '#6b7280') + '20', color: step.color || '#6b7280' }}>{step.name}</span>
                        {i < Math.min(workflow.steps.length - 1, 3) && <ArrowRight size={12} className="text-gray-300" />}
                      </React.Fragment>
                    ))}
                    {workflow.steps?.length > 4 && <span className="text-xs text-gray-400">+{workflow.steps.length - 4} more</span>}
                  </div>
                  <button onClick={() => openCreateInstance(workflow)} className="w-full mt-2 py-2 border border-purple-200 text-purple-600 rounded-lg text-sm font-medium hover:bg-purple-50 flex items-center justify-center gap-2">
                    <Play size={14} /> Start Instance
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ===== INSTANCES TAB ===== */}
      {activeTab === 'instances' && (
        <>
          {loadingInstances ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : instances.length === 0 ? (
            <div className="text-center py-12"><p className="text-gray-400">No running instances</p></div>
          ) : (
            <div className="space-y-3">
              {instances.map((instance) => (
                <div key={instance.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-purple-50 rounded-lg"><Workflow size={20} className="text-purple-600" /></div>
                      <div>
                        <h3 className="font-medium text-gray-800">{instance.title}</h3>
                        <p className="text-sm text-gray-400">{instance.workflow?.name} · {instance.project?.name || 'No project'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[instance.status]}`}>{instance.status}</span>
                      <button onClick={() => openInstanceDetail(instance)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600"><ChevronRight size={18} /></button>
                    </div>
                  </div>
                  {instance.steps && instance.steps.length > 0 && (
                    <div className="flex items-center gap-1 mt-3 pt-3 border-t border-gray-100 overflow-x-auto">
                      {instance.steps.map((s, i) => (
                        <React.Fragment key={i}>
                          <div className={`shrink-0 w-3 h-3 rounded-full ${s.status === 'COMPLETED' ? 'bg-green-500' : s.status === 'IN_PROGRESS' ? 'bg-blue-500 animate-pulse' : s.status === 'SKIPPED' ? 'bg-red-400' : 'bg-gray-200'}`} title={`${s.step?.name}: ${s.status}`} />
                          {i < instance.steps.length - 1 && <div className="w-4 h-0.5 bg-gray-200 shrink-0" />}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ===== CREATE/EDIT WORKFLOW MODAL ===== */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingWorkflow ? 'Edit Workflow' : 'New Workflow'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Workflow Name" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Purchase Request" required error={formErrors.name} />
          <FormField label="Description" name="description" type="textarea" value={form.description} onChange={handleChange} placeholder="Describe the workflow..." rows={2} />

          {/* Steps Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Steps <span className="text-red-500">*</span></label>
              <button type="button" onClick={() => { setShowStepForm(!showStepForm); setEditingStepIndex(null); setStepForm(emptyStep()); }} className="text-sm text-purple-600 hover:text-purple-800 font-medium flex items-center gap-1"><Plus size={14} /> Add Step</button>
            </div>
            {formErrors.steps && <p className="text-xs text-red-500 mb-2">{formErrors.steps}</p>}

            {/* Add/Edit Step Form */}
            {showStepForm && (
              <div className="bg-gray-50 rounded-lg p-4 mb-3 space-y-3 border border-gray-200">
                <h4 className="text-sm font-medium text-gray-700">{editingStepIndex !== null ? 'Edit Step' : 'New Step'}</h4>
                <div className="grid grid-cols-3 gap-3">
                  <FormField label="Step Name" name="name" value={stepForm.name} onChange={(e) => setStepForm({ ...stepForm, name: e.target.value })} placeholder="e.g. Manager Approval" />
                  <FormField label="Type" name="type" type="select" value={stepForm.type} onChange={(e) => setStepForm({ ...stepForm, type: e.target.value, color: stepTypeColors[e.target.value] || '#6b7280' })} options={[{ value: 'START', label: 'Start' }, { value: 'FORM', label: 'Form' }, { value: 'APPROVAL', label: 'Approval' }, { value: 'CONDITION', label: 'Condition' }, { value: 'NOTIFICATION', label: 'Notification' }, { value: 'FINISH', label: 'Finish' }]} />
                  <FormField label="SLA (hours)" name="sla" type="number" value={stepForm.sla} onChange={(e) => setStepForm({ ...stepForm, sla: e.target.value })} placeholder="24" />
                </div>
                <FormField label="Description" name="description" value={stepForm.description} onChange={(e) => setStepForm({ ...stepForm, description: e.target.value })} placeholder="Step description..." />
                <div className="flex items-center gap-3">
                  <label className="text-sm text-gray-600">Color:</label>
                  <input type="color" value={stepForm.color} onChange={(e) => setStepForm({ ...stepForm, color: e.target.value })} className="w-8 h-8 rounded cursor-pointer" />
                </div>

                {/* Form Schema Editor for this step */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Settings size={14} className="inline mr-1" />
                    Form Fields
                  </label>
                  <p className="text-xs text-gray-400 mb-2">Define what fields users must fill when processing this step</p>
                  <FormSchemaEditor
                    fields={stepForm.formSchema || []}
                    onChange={(fields) => setStepForm({ ...stepForm, formSchema: fields })}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
                  <button type="button" onClick={() => { setShowStepForm(false); setEditingStepIndex(null); setStepForm(emptyStep()); }} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-100">Cancel</button>
                  <button type="button" onClick={editingStepIndex !== null ? updateStep : addStep} disabled={!stepForm.name.trim()} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 disabled:opacity-50">
                    {editingStepIndex !== null ? 'Update Step' : 'Add Step'}
                  </button>
                </div>
              </div>
            )}

            {/* Steps List */}
            {form.steps.length > 0 ? (
              <div className="space-y-2">
                {form.steps.map((step, index) => (
                  <div key={step.id || index} className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg">
                    <span className="text-xs text-gray-400 w-6">{index + 1}</span>
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: step.color || '#6b7280' }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800">{step.name}</p>
                      <p className="text-xs text-gray-400">
                        {step.type}{step.sla ? ` · ${step.sla}h SLA` : ''}
                        {step.formSchema?.length > 0 && <span className="ml-2 text-purple-500">· {step.formSchema.length} form field{step.formSchema.length !== 1 ? 's' : ''}</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveStep(index, 'up')} disabled={index === 0} className="p-1 rounded hover:bg-gray-100 text-gray-400 disabled:opacity-30">↑</button>
                      <button type="button" onClick={() => moveStep(index, 'down')} disabled={index === form.steps.length - 1} className="p-1 rounded hover:bg-gray-100 text-gray-400 disabled:opacity-30">↓</button>
                      <button type="button" onClick={() => startEditStep(index)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600" title="Edit"><Edit size={14} /></button>
                      <button type="button" onClick={() => removeStep(index)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              !showStepForm && <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-lg"><p className="text-sm text-gray-400">No steps yet. Click "Add Step" to build your workflow.</p></div>
            )}
          </div>

          {(createMutation.error || updateMutation.error) && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{createMutation.error?.response?.data?.message || updateMutation.error?.response?.data?.message || 'An error occurred'}</div>}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={closeModal} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}{editingWorkflow ? 'Update Workflow' : 'Create Workflow'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ===== WORKFLOW DETAIL MODAL ===== */}
      <Modal isOpen={isDetailOpen} onClose={() => { setIsDetailOpen(false); setViewingWorkflow(null); }} title="Workflow Details" size="lg">
        {viewingWorkflow && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-50 rounded-lg"><Workflow size={24} className="text-purple-600" /></div>
              <div><h3 className="text-lg font-semibold text-gray-800">{viewingWorkflow.name}</h3><p className="text-sm text-gray-400">{viewingWorkflow._count?.instances || 0} instances · {viewingWorkflow.steps?.length || 0} steps</p></div>
            </div>
            {viewingWorkflow.description && <div><h4 className="text-sm font-medium text-gray-500 mb-1">Description</h4><p className="text-sm text-gray-700">{viewingWorkflow.description}</p></div>}
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2">Steps</h4>
              <div className="space-y-2">
                {viewingWorkflow.steps?.map((step, i) => (
                  <div key={step.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <span className="text-xs text-gray-400 w-6">{i + 1}</span>
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: step.color || '#6b7280' }} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">{step.name}</p>
                      <p className="text-xs text-gray-400">
                        {step.type}{step.sla ? ` · ${step.sla}h SLA` : ''}
                        {step.formSchema?.length > 0 && <span className="ml-2 text-purple-500">· {step.formSchema.length} form field{step.formSchema.length !== 1 ? 's' : ''}</span>}
                      </p>
                    </div>
                    {i < viewingWorkflow.steps.length - 1 && <ArrowRight size={14} className="text-gray-300" />}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button onClick={() => { setIsDetailOpen(false); openDesigner(viewingWorkflow); }} className="px-4 py-2 border border-purple-300 text-purple-600 rounded-lg hover:bg-purple-50 text-sm font-medium flex items-center gap-2"><PenTool size={16} /> Design</button>
              <button onClick={() => { setIsDetailOpen(false); openCreateInstance(viewingWorkflow); }} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium flex items-center gap-2"><Play size={16} /> Start Instance</button>
              <button onClick={() => { setIsDetailOpen(false); openEdit(viewingWorkflow); }} className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 text-sm font-medium flex items-center gap-2"><Edit size={16} /> Edit</button>
            </div>
          </div>
        )}
      </Modal>

      {/* ===== CREATE INSTANCE MODAL ===== */}
      <Modal isOpen={isInstanceModalOpen} onClose={() => setIsInstanceModalOpen(false)} title="Start Workflow Instance" size="md">
        <form onSubmit={(e) => { e.preventDefault(); createInstanceMutation.mutate({ id: selectedWorkflow?.id, data: instanceForm }); }} className="space-y-4">
          <p className="text-sm text-gray-500">Starting instance for: <strong>{selectedWorkflow?.name}</strong></p>
          <FormField label="Instance Title" name="title" value={instanceForm.title} onChange={(e) => setInstanceForm({ ...instanceForm, title: e.target.value })} placeholder="e.g. Purchase Request #001" required />
          <FormField label="Project" name="projectId" type="select" value={instanceForm.projectId} onChange={(e) => setInstanceForm({ ...instanceForm, projectId: e.target.value })} placeholder="Select project..." options={projects.map(p => ({ value: p.id, label: p.name }))} />
          {createInstanceMutation.error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{createInstanceMutation.error?.response?.data?.message || 'Failed to create instance'}</div>}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={() => setIsInstanceModalOpen(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium">Cancel</button>
            <button type="submit" disabled={createInstanceMutation.isPending || !instanceForm.title.trim()} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {createInstanceMutation.isPending && <Loader2 size={16} className="animate-spin" />} Start
            </button>
          </div>
        </form>
      </Modal>

      {/* ===== INSTANCE DETAIL MODAL ===== */}
      <Modal isOpen={isInstanceDetailOpen} onClose={() => { setIsInstanceDetailOpen(false); setViewingInstance(null); setStepFormData({}); }} title="Workflow Instance" size="xl">
        {viewingInstance && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div><h3 className="text-lg font-semibold text-gray-800">{viewingInstance.title}</h3><p className="text-sm text-gray-400">{viewingInstance.workflow?.name} · {viewingInstance.project?.name || 'No project'}</p></div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[viewingInstance.status]}`}>{viewingInstance.status}</span>
            </div>

            {/* Steps Progress */}
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-3">Progress</h4>
              <div className="space-y-3">
                {viewingInstance.steps?.map((s, i) => (
                  <div key={i} className={`rounded-lg border overflow-hidden ${s.status === 'COMPLETED' ? 'bg-green-50 border-green-200' : s.status === 'IN_PROGRESS' ? 'bg-blue-50 border-blue-200' : s.status === 'SKIPPED' ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="flex items-start gap-4 p-4">
                      <div className="mt-0.5">
                        {s.status === 'COMPLETED' ? <CheckCircle2 size={20} className="text-green-500" /> : s.status === 'IN_PROGRESS' ? <Clock size={20} className="text-blue-500 animate-pulse" /> : s.status === 'SKIPPED' ? <XCircle size={20} className="text-red-400" /> : <div className="w-5 h-5 rounded-full border-2 border-gray-300" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-800">{s.step?.name}</p>
                          <span className="text-xs text-gray-400">{s.status}</span>
                        </div>
                        {s.step?.description && <p className="text-xs text-gray-500 mt-0.5">{s.step.description}</p>}
                        {s.completedAt && <p className="text-xs text-gray-400 mt-1">Completed: {new Date(s.completedAt).toLocaleString()}</p>}

                        {/* Show submitted form data */}
                        {s.formData && Object.keys(s.formData).length > 0 && (
                          <div className="mt-2 p-2 bg-white/60 rounded border border-gray-200">
                            <p className="text-xs font-medium text-gray-500 mb-1">Submitted Data:</p>
                            <div className="grid grid-cols-2 gap-1">
                              {Object.entries(s.formData).map(([key, val]) => (
                                <div key={key} className="text-xs">
                                  <span className="text-gray-400">{key}:</span>{' '}
                                  <span className="text-gray-700">{typeof val === 'object' ? JSON.stringify(val) : String(val)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Dynamic Form for IN_PROGRESS step */}
                    {s.status === 'IN_PROGRESS' && s.step?.formSchema && s.step.formSchema.length > 0 && (
                      <div className="px-4 pb-4 border-t border-blue-200">
                        <div className="pt-3">
                          <h5 className="text-sm font-medium text-blue-700 mb-3">📝 Fill Form to Proceed</h5>
                          <DynamicForm
                            fields={s.step.formSchema}
                            values={stepFormData[s.stepId] || {}}
                            onChange={(vals) => setStepFormData(prev => ({ ...prev, [s.stepId]: vals }))}
                          />
                          <div className="flex gap-2 mt-4">
                            <button
                              onClick={() => handleAdvanceStep(viewingInstance.id, s.stepId, stepFormData[s.stepId] || {})}
                              disabled={advanceMutation.isPending}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                            >
                              {advanceMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                              <CheckCircle2 size={14} /> Submit & Advance
                            </button>
                            <button
                              onClick={() => handleRejectStep(viewingInstance.id, s.stepId)}
                              disabled={rejectMutation.isPending}
                              className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Simple approve/reject for steps without form schema */}
                    {s.status === 'IN_PROGRESS' && (!s.step?.formSchema || s.step.formSchema.length === 0) && (
                      <div className="px-4 pb-4 flex gap-2 border-t border-blue-200 pt-3">
                        <button
                          onClick={() => handleAdvanceStep(viewingInstance.id, s.stepId, {})}
                          disabled={advanceMutation.isPending}
                          className="px-3 py-1.5 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 flex items-center gap-1"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                        <button
                          onClick={() => handleRejectStep(viewingInstance.id, s.stepId)}
                          className="px-3 py-1.5 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700 flex items-center gap-1"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Tasks */}
            {viewingInstance.tasks && viewingInstance.tasks.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">Tasks</h4>
                <div className="space-y-2">
                  {viewingInstance.tasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <CheckSquare size={16} className={task.status === 'DONE' ? 'text-green-500' : 'text-gray-300'} />
                      <span className="text-sm text-gray-700">{task.title}</span>
                      <span className="text-xs text-gray-400 ml-auto">{task.assignee?.fullName || 'Unassigned'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            {viewingInstance.comments && viewingInstance.comments.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">Comments</h4>
                <div className="space-y-2">
                  {viewingInstance.comments.map((comment) => (
                    <div key={comment.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-1"><span className="text-xs font-medium text-gray-700">{comment.user?.fullName}</span><span className="text-xs text-gray-400">{new Date(comment.createdAt).toLocaleString()}</span></div>
                      <p className="text-sm text-gray-600">{comment.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ===== DELETE CONFIRMATION ===== */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Workflow" size="sm">
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.</p>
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

export default Workflows;
