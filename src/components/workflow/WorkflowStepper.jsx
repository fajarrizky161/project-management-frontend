import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getStepperCurrentStep, submitStepperStep } from '../../api';
import {
  CheckCircle2, Circle, ArrowRight, ArrowLeft, Loader2,
  Clock, User, AlertCircle, ChevronRight, FileText, CheckCircle,
  XCircle, Play, Flag, Bell, GitBranch,
} from 'lucide-react';

const STEP_TYPE_ICONS = {
  START: Play,
  FORM: FileText,
  APPROVAL: CheckCircle,
  CONDITION: GitBranch,
  NOTIFICATION: Bell,
  FINISH: Flag,
};

const STEP_STATUS_COLORS = {
  COMPLETED: 'bg-green-500 border-green-500',
  IN_PROGRESS: 'bg-blue-500 border-blue-500 ring-4 ring-blue-100',
  PENDING: 'bg-gray-200 border-gray-300',
  SKIPPED: 'bg-gray-200 border-gray-300',
};

const STEP_STATUS_ICONS = {
  COMPLETED: CheckCircle2,
  IN_PROGRESS: null,
  PENDING: Circle,
  SKIPPED: XCircle,
};

// ─── Render form fields from formSchema ───
const DynamicForm = ({ fields, values, onChange, errors }) => {
  if (!fields || fields.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        <FileText size={24} className="mx-auto mb-2 opacity-50" />
        No form fields defined for this step
      </div>
    );
  }

  const handleFieldChange = (fieldName, value) => {
    onChange({ ...values, [fieldName]: value });
  };

  return (
    <div className="space-y-4">
      {fields.map((field, idx) => {
        const fieldKey = field.name || field.label || `field-${idx}`;
        const value = values[fieldKey] || '';
        const error = errors?.[fieldKey];

        return (
          <div key={idx}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {field.label || field.name}
              {field.required && <span className="text-red-500 ml-0.5">*</span>}
            </label>

            {field.type === 'textarea' ? (
              <textarea
                value={value}
                onChange={(e) => handleFieldChange(fieldKey, e.target.value)}
                placeholder={field.placeholder}
                rows={3}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
              />
            ) : field.type === 'select' ? (
              <select
                value={value}
                onChange={(e) => handleFieldChange(fieldKey, e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
              >
                <option value="">{field.placeholder || 'Select...'}</option>
                {(field.options || []).map((opt, i) => (
                  <option key={i} value={typeof opt === 'string' ? opt : opt.value}>
                    {typeof opt === 'string' ? opt : opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'checkbox' ? (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!value}
                  onChange={(e) => handleFieldChange(fieldKey, e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-600">{field.placeholder || 'Yes'}</span>
              </label>
            ) : field.type === 'date' ? (
              <input
                type="date"
                value={value}
                onChange={(e) => handleFieldChange(fieldKey, e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
              />
            ) : field.type === 'number' ? (
              <input
                type="number"
                value={value}
                onChange={(e) => handleFieldChange(fieldKey, e.target.value)}
                placeholder={field.placeholder}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
              />
            ) : (
              <input
                type="text"
                value={value}
                onChange={(e) => handleFieldChange(fieldKey, e.target.value)}
                placeholder={field.placeholder}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
              />
            )}

            {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
          </div>
        );
      })}
    </div>
  );
};

// ─── Main Stepper Component ───
const WorkflowStepper = ({ projectId, onComplete }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['stepper', projectId],
    queryFn: () => getStepperCurrentStep(projectId),
    enabled: !!projectId,
  });

  const submitMutation = useMutation({
    mutationFn: ({ instanceId, stepId, formData }) => submitStepperStep(instanceId, stepId, formData),
    onSuccess: (res) => {
      setFormData({});
      setFormErrors({});
      if (res.data.data.isCompleted) {
        onComplete?.();
      }
      refetch();
    },
  });

  const instance = data?.data?.data?.instance;
  const currentStep = data?.data?.data?.currentStep;
  const totalSteps = data?.data?.data?.totalSteps || 0;
  const currentIndex = data?.data?.data?.currentIndex || 0;

  // Pre-fill form data from existing step data
  useEffect(() => {
    if (currentStep?.formData) {
      setFormData(currentStep.formData);
    } else {
      setFormData({});
    }
    setFormErrors({});
  }, [currentStep?.id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-blue-500" />
      </div>
    );
  }

  if (!instance) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
          <FileText size={28} className="text-gray-300" />
        </div>
        <h3 className="text-lg font-semibold text-gray-400 mb-2">No Active Workflow</h3>
        <p className="text-sm text-gray-400">This project doesn't have an active workflow instance yet.</p>
      </div>
    );
  }

  if (instance.status === 'COMPLETED') {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 rounded-2xl bg-green-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} className="text-green-500" />
        </div>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Workflow Completed!</h3>
        <p className="text-sm text-gray-400">All steps have been completed successfully.</p>
      </div>
    );
  }

  const steps = instance.steps || [];
  const currentStepIndex = steps.findIndex(s => s.status === 'IN_PROGRESS');
  const currentStepData = steps[currentStepIndex];
  const stepConfig = currentStepData?.step;

  const validateForm = () => {
    if (!stepConfig?.formSchema || stepConfig.formSchema.length === 0) return true;
    const errors = {};
    stepConfig.formSchema.forEach((field, idx) => {
      const fieldKey = field.name || field.label || `field-${idx}`;
      if (field.required && !formData[fieldKey] && formData[fieldKey] !== false) {
        errors[fieldKey] = `${field.label || field.name} is required`;
      }
    });
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      await submitMutation.mutateAsync({
        instanceId: instance.id,
        stepId: currentStepData.stepId,
        formData,
      });
    } catch (err) {
      // error handled by mutation
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* ─── Step Progress Bar ─── */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">
            Step {currentIndex} of {totalSteps}
          </span>
          <span className="text-xs text-gray-400">
            {instance.title}
          </span>
        </div>
        {/* Progress bar */}
        <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${(currentIndex / totalSteps) * 100}%` }}
          />
        </div>
        {/* Step indicators */}
        <div className="flex items-center justify-between">
          {steps.map((step, idx) => {
            const StepIcon = STEP_STATUS_ICONS[step.status];
            const isActive = step.status === 'IN_PROGRESS';
            const isCompleted = step.status === 'COMPLETED';
            const stepTypeIcon = STEP_TYPE_ICONS[step.step?.type] || FileText;

            return (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center relative">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      isCompleted
                        ? 'bg-green-500 border-green-500 text-white'
                        : isActive
                        ? 'bg-blue-500 border-blue-500 text-white ring-4 ring-blue-100'
                        : 'bg-white border-gray-200 text-gray-400'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <stepTypeIcon size={16} />
                    )}
                  </div>
                  <p className={`text-[10px] mt-1.5 text-center max-w-[70px] truncate ${
                    isActive ? 'text-blue-600 font-semibold' : isCompleted ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {step.step?.name || `Step ${idx + 1}`}
                  </p>
                  {step.estimatedHours && (
                    <p className="text-[9px] text-gray-300 flex items-center gap-0.5">
                      <Clock size={8} /> {step.estimatedHours}h
                    </p>
                  )}
                </div>
                {idx < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 rounded ${
                    isCompleted ? 'bg-green-400' : 'bg-gray-200'
                  }`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ─── Current Step Card ─── */}
      {currentStepData && stepConfig && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Step Header */}
          <div
            className="px-6 py-4 border-b border-gray-100"
            style={{ borderLeftWidth: 4, borderLeftColor: stepConfig.color || '#3b82f6' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="p-2.5 rounded-xl"
                style={{ backgroundColor: (stepConfig.color || '#3b82f6') + '15', color: stepConfig.color || '#3b82f6' }}
              >
                {React.createElement(STEP_TYPE_ICONS[stepConfig.type] || FileText, { size: 20 })}
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-gray-800">{stepConfig.name}</h2>
                {stepConfig.description && (
                  <p className="text-sm text-gray-400 mt-0.5">{stepConfig.description}</p>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-gray-400">
                {stepConfig.sla && (
                  <span className="flex items-center gap-1 bg-amber-50 text-amber-600 px-2 py-1 rounded-full">
                    <Clock size={12} /> {stepConfig.sla}h SLA
                  </span>
                )}
                {stepConfig.assignedUser && (
                  <span className="flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-1 rounded-full">
                    <User size={12} /> {stepConfig.assignedUser.fullName}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Step Form */}
          <div className="p-6">
            <DynamicForm
              fields={stepConfig.formSchema || []}
              values={formData}
              onChange={setFormData}
              errors={formErrors}
            />
          </div>

          {/* Step Actions */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
            <div className="text-xs text-gray-400">
              {currentIndex > 1 && (
                <span className="flex items-center gap-1">
                  <ArrowLeft size={12} /> Previous steps completed
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {Object.keys(formErrors).length > 0 && (
                <span className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle size={12} /> Please fill required fields
                </span>
              )}
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 transition-colors"
              >
                {isSubmitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : currentIndex === totalSteps ? (
                  <>
                    <CheckCircle2 size={16} /> Complete
                  </>
                ) : (
                  <>
                    Next <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Completed Steps Summary ─── */}
      {steps.filter(s => s.status === 'COMPLETED').length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-gray-500 mb-3">Completed Steps</h3>
          <div className="space-y-2">
            {steps
              .filter(s => s.status === 'COMPLETED')
              .map((step) => (
                <div key={step.id} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100">
                  <CheckCircle2 size={16} className="text-green-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-green-800">{step.step?.name}</p>
                    {step.completedAt && (
                      <p className="text-[10px] text-green-500">
                        Completed {new Date(step.completedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                  {step.actualHours != null && (
                    <span className="text-xs text-green-600">{step.actualHours}h</span>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkflowStepper;
