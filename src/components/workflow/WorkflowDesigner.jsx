import React, { useState, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getUsers } from '../../api';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  rectIntersection,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Play,
  FileText,
  CheckCircle,
  GitBranch,
  Bell,
  Flag,
  Plus,
  Trash2,
  Settings,
  Save,
  X,
  GripVertical,
  ArrowDown,
  ChevronRight,
  Palette,
  User,
  Clock,
} from 'lucide-react';
import FormSchemaEditor from '../FormSchemaEditor';

const STEP_TYPES = [
  { value: 'START', label: 'Start', icon: Play, color: '#3b82f6', description: 'Starting point of the workflow' },
  { value: 'FORM', label: 'Form', icon: FileText, color: '#8b5cf6', description: 'Fill in form fields' },
  { value: 'APPROVAL', label: 'Approval', icon: CheckCircle, color: '#f59e0b', description: 'Requires approval' },
  { value: 'CONDITION', label: 'Condition', icon: GitBranch, color: '#06b6d4', description: 'Branching logic' },
  { value: 'NOTIFICATION', label: 'Notification', icon: Bell, color: '#ec4899', description: 'Send notification' },
  { value: 'FINISH', label: 'Finish', icon: Flag, color: '#6b7280', description: 'End of workflow' },
];

const getStepTypeConfig = (type) => STEP_TYPES.find(t => t.value === type) || STEP_TYPES[1];

// ─── Draggable Step from Palette ───
const PaletteStep = ({ type }) => {
  const config = getStepTypeConfig(type);
  const Icon = config.icon;

  return (
    <div
      className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg cursor-grab hover:border-purple-300 hover:shadow-sm transition-all group"
      data-palette-type={type}
    >
      <div
        className="p-2 rounded-lg shrink-0"
        style={{ backgroundColor: config.color + '15', color: config.color }}
      >
        <Icon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-700">{config.label}</p>
        <p className="text-xs text-gray-400 truncate">{config.description}</p>
      </div>
      <GripVertical size={14} className="text-gray-300 group-hover:text-gray-400" />
    </div>
  );
};

// ─── Sortable Step on Canvas ───
const CanvasStep = ({ step, index, onEdit, onDelete, isSelected, onSelect }) => {
  const config = getStepTypeConfig(step.type);
  const Icon = config.icon;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative ${isSelected ? 'ring-2 ring-purple-500' : ''}`}
      onClick={() => onSelect(step.id)}
    >
      {/* Connector arrow above */}
      {index > 0 && (
        <div className="flex justify-center -mt-2 mb-1">
          <ArrowDown size={16} className="text-gray-300" />
        </div>
      )}

      <div
        className={`bg-white rounded-xl border-2 overflow-hidden transition-all ${
          isSelected ? 'border-purple-400 shadow-lg shadow-purple-100' : 'border-gray-200 hover:border-gray-300'
        }`}
      >
        {/* Step Header */}
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{ borderLeftWidth: 4, borderLeftColor: step.color || config.color }}
        >
          <div
            className="p-2 rounded-lg shrink-0"
            style={{ backgroundColor: (step.color || config.color) + '15', color: step.color || config.color }}
          >
            <Icon size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-800">{step.name || 'Untitled Step'}</p>
            <p className="text-xs text-gray-400">
              {config.label}
              {step.sla ? ` · ${step.sla}h SLA` : ''}
              {step.estimatedHours ? ` · ${step.estimatedHours}h est.` : ''}
              {step.assignedUserId ? ` · Assigned` : ''}
              {step.formSchema?.length > 0 && (
                <span className="ml-1 text-purple-500">· {step.formSchema.length} field{step.formSchema.length !== 1 ? 's' : ''}</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              {...attributes}
              {...listeners}
              className="p-1.5 rounded hover:bg-gray-100 text-gray-400 cursor-grab active:cursor-grabbing"
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(step.id); }}
              className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-amber-600"
            >
              <Settings size={14} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(step.id); }}
              className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Step description preview */}
        {step.description && (
          <div className="px-4 pb-3 -mt-1">
            <p className="text-xs text-gray-400 line-clamp-2">{step.description}</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Step Editor Panel ───
const StepEditor = ({ step, onUpdate, onClose }) => {
  const config = getStepTypeConfig(step.type);
  const [localStep, setLocalStep] = useState({ ...step });

  const { data: usersData } = useQuery({
    queryKey: ['users-assign'],
    queryFn: () => getUsers({ limit: 100 }),
    staleTime: 60000,
  });
  const users = usersData?.data?.data?.users || usersData?.data?.data || [];

  const handleSave = () => {
    onUpdate(localStep);
    onClose();
  };

  return (
    <div className="bg-white border-l border-gray-200 w-80 overflow-y-auto shrink-0">
      <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between z-10">
        <h3 className="text-sm font-semibold text-gray-800">Edit Step</h3>
        <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 text-gray-400">
          <X size={16} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Step Type */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Step Type</label>
          <div className="grid grid-cols-2 gap-1.5">
            {STEP_TYPES.map((t) => {
              const TIcon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setLocalStep({ ...localStep, type: t.value, color: t.color })}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium transition-all ${
                    localStep.type === t.value
                      ? 'border-purple-300 bg-purple-50 text-purple-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <TIcon size={14} style={{ color: t.color }} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Name */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Step Name *</label>
          <input
            type="text"
            value={localStep.name}
            onChange={(e) => setLocalStep({ ...localStep, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            placeholder="e.g. Manager Approval"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
          <textarea
            value={localStep.description || ''}
            onChange={(e) => setLocalStep({ ...localStep, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
            rows={2}
            placeholder="Step description..."
          />
        </div>

        {/* Color */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={localStep.color || config.color}
              onChange={(e) => setLocalStep({ ...localStep, color: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-gray-200"
            />
            <div className="flex gap-1">
              {['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899', '#06b6d4', '#ef4444', '#6b7280'].map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setLocalStep({ ...localStep, color: c })}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${localStep.color === c ? 'border-gray-800 scale-110' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* SLA */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">SLA (hours)</label>
          <input
            type="number"
            value={localStep.sla || ''}
            onChange={(e) => setLocalStep({ ...localStep, sla: e.target.value ? parseInt(e.target.value) : null })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            placeholder="24"
          />
        </div>

        {/* Estimated Hours */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            <Clock size={12} className="inline mr-1" />
            Estimated Hours
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            value={localStep.estimatedHours || ''}
            onChange={(e) => setLocalStep({ ...localStep, estimatedHours: e.target.value ? parseFloat(e.target.value) : null })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            placeholder="e.g. 4"
          />
        </div>

        {/* Assign to User */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            <User size={12} className="inline mr-1" />
            Assign to User
          </label>
          <select
            value={localStep.assignedUserId || ''}
            onChange={(e) => setLocalStep({ ...localStep, assignedUserId: e.target.value || null })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none bg-white"
          >
            <option value="">— Not assigned —</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {u.fullName}{u.jobTitle ? ` (${u.jobTitle})` : ''}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-gray-400 mt-1">Task will auto-create for this user when step is reached</p>
        </div>

        {/* Form Schema Editor */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            <FileText size={12} className="inline mr-1" />
            Form Fields
          </label>
          <p className="text-xs text-gray-400 mb-2">Define fields for this step</p>
          <FormSchemaEditor
            fields={localStep.formSchema || []}
            onChange={(fields) => setLocalStep({ ...localStep, formSchema: fields })}
          />
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={!localStep.name.trim()}
          className="w-full py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save size={14} /> Save Changes
        </button>
      </div>
    </div>
  );
};

// ─── Main Designer Component ───
const WorkflowDesigner = ({ workflow, onSave, onCancel }) => {
  const [steps, setSteps] = useState(workflow?.steps || []);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [editingStepId, setEditingStepId] = useState(null);
  const [activeDragId, setActiveDragId] = useState(null);
  const [activeDragType, setActiveDragType] = useState(null);
  const [workflowName, setWorkflowName] = useState(workflow?.name || '');
  const [workflowDesc, setWorkflowDesc] = useState(workflow?.description || '');
  const canvasRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const selectedStep = steps.find(s => s.id === selectedStepId);
  const editingStep = steps.find(s => s.id === editingStepId);

  // ─── Generate unique ID ───
  const genId = () => `step-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // ─── Create a new step from type ───
  const createStep = useCallback((type) => {
    const config = getStepTypeConfig(type);
    return {
      id: genId(),
      name: '',
      description: '',
      type,
      color: config.color,
      sla: null,
      estimatedHours: null,
      assignedUserId: null,
      formSchema: [],
      order: steps.length,
    };
  }, [steps.length]);

  // ─── Drag from palette ───
  const handleDragStart = (event) => {
    const { active } = event;
    // Check if dragging from palette
    const paletteEl = document.querySelector(`[data-palette-type]`);
    if (paletteEl) {
      // Find which palette type is being dragged
      const paletteTypes = Array.from(document.querySelectorAll('[data-palette-type]'));
      // We'll use a simpler approach: store the type on the element
    }
    setActiveDragId(active.id);
  };

  // ─── Drop on canvas ───
  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveDragId(null);
    setActiveDragType(null);

    if (!over) return;

    // Check if this is a palette drop (new step)
    const activeEl = document.querySelector(`[data-palette-type]`);
    if (activeEl && !steps.find(s => s.id === active.id)) {
      // This is a new step from palette — but we handle this via click instead
      return;
    }

    // Reordering existing steps
    if (active.id !== over.id) {
      setSteps((prev) => {
        const oldIndex = prev.findIndex(s => s.id === active.id);
        const newIndex = prev.findIndex(s => s.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return arrayMove(prev, oldIndex, newIndex).map((s, i) => ({ ...s, order: i }));
      });
    }
  };

  // ─── Add step from palette click ───
  const addStepFromPalette = (type) => {
    const newStep = createStep(type);
    setSteps([...steps, newStep]);
    setSelectedStepId(newStep.id);
    setEditingStepId(newStep.id);
  };

  // ─── Delete step ───
  const deleteStep = (id) => {
    setSteps(prev => prev.filter(s => s.id !== id).map((s, i) => ({ ...s, order: i })));
    if (selectedStepId === id) setSelectedStepId(null);
    if (editingStepId === id) setEditingStepId(null);
  };

  // ─── Update step ───
  const updateStep = (updatedStep) => {
    setSteps(prev => prev.map(s => s.id === updatedStep.id ? updatedStep : s));
  };

  // ─── Save workflow ───
  const handleSave = () => {
    if (!workflowName.trim()) return;
    const payload = {
      name: workflowName,
      description: workflowDesc,
      steps: steps.map((s, i) => ({
        id: s.id.startsWith('temp-') ? undefined : s.id,
        name: s.name,
        description: s.description,
        type: s.type,
        color: s.color,
        sla: s.sla,
        estimatedHours: s.estimatedHours || null,
        assignedUserId: s.assignedUserId || null,
        order: i,
        formSchema: s.formSchema?.length > 0 ? s.formSchema : null,
      })),
    };
    onSave(payload);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* ─── Top Toolbar ─── */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onCancel} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X size={18} />
          </button>
          <div className="h-6 w-px bg-gray-200" />
          <input
            type="text"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            className="text-lg font-semibold text-gray-800 bg-transparent border-none outline-none focus:ring-0 placeholder-gray-300"
            placeholder="Workflow Name"
          />
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
            {steps.length} step{steps.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={!workflowName.trim() || steps.length === 0}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
          >
            <Save size={16} /> Save Workflow
          </button>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ─── Left: Component Palette ─── */}
        <div className="w-64 bg-white border-r border-gray-200 overflow-y-auto shrink-0">
          <div className="sticky top-0 bg-white border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Palette size={14} /> Components
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">Click to add to canvas</p>
          </div>
          <div className="p-3 space-y-2">
            {STEP_TYPES.map((t) => {
              const TIcon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => addStepFromPalette(t.value)}
                  className="w-full flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg hover:border-purple-300 hover:shadow-sm transition-all text-left group"
                >
                  <div
                    className="p-2 rounded-lg shrink-0"
                    style={{ backgroundColor: t.color + '15', color: t.color }}
                  >
                    <TIcon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-700">{t.label}</p>
                    <p className="text-xs text-gray-400 truncate">{t.description}</p>
                  </div>
                  <Plus size={14} className="text-gray-300 group-hover:text-purple-500 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── Center: Canvas ─── */}
        <div className="flex-1 overflow-y-auto p-6" ref={canvasRef}>
          <div className="max-w-lg mx-auto">
            {steps.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-purple-50 flex items-center justify-center mx-auto mb-4">
                  <GitBranch size={32} className="text-purple-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-400 mb-2">Start Building</h3>
                <p className="text-sm text-gray-400 max-w-xs mx-auto">
                  Click on components from the left palette to add steps to your workflow
                </p>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-1">
                    {steps.map((step, index) => (
                      <CanvasStep
                        key={step.id}
                        step={step}
                        index={index}
                        isSelected={selectedStepId === step.id}
                        onSelect={setSelectedStepId}
                        onEdit={(id) => setEditingStepId(id)}
                        onDelete={deleteStep}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}

            {/* Add step button at bottom */}
            {steps.length > 0 && (
              <div className="mt-4 flex justify-center">
                <div className="relative group">
                  <button className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-400 hover:border-purple-300 hover:text-purple-500 transition-all">
                    <Plus size={16} /> Add Step
                  </button>
                  {/* Dropdown */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-20">
                    <div className="bg-white rounded-xl shadow-xl border border-gray-200 p-2 min-w-[200px]">
                      {STEP_TYPES.map((t) => {
                        const TIcon = t.icon;
                        return (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => addStepFromPalette(t.value)}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 text-left"
                          >
                            <TIcon size={14} style={{ color: t.color }} />
                            <span className="text-sm text-gray-700">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── Right: Step Editor Panel ─── */}
        {editingStep && (
          <StepEditor
            step={editingStep}
            onUpdate={updateStep}
            onClose={() => setEditingStepId(null)}
          />
        )}
      </div>
    </div>
  );
};

export default WorkflowDesigner;
