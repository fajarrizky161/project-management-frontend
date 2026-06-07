import React, { useState } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, Settings } from 'lucide-react';

const FIELD_TYPES = [
  { value: 'text', label: 'Text', icon: '📝' },
  { value: 'textarea', label: 'Text Area', icon: '📄' },
  { value: 'number', label: 'Number', icon: '🔢' },
  { value: 'select', label: 'Select / Dropdown', icon: '📋' },
  { value: 'radio', label: 'Radio Button', icon: '🔘' },
  { value: 'checkbox', label: 'Checkbox', icon: '☑️' },
  { value: 'date', label: 'Date', icon: '📅' },
  { value: 'file', label: 'File Upload', icon: '📎' },
  { value: 'user', label: 'User Picker', icon: '👤' },
  { value: 'currency', label: 'Currency', icon: '💰' },
];

const emptyField = () => ({
  id: `field-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  name: '',
  label: '',
  type: 'text',
  required: false,
  placeholder: '',
  options: [],
  defaultValue: '',
  helpText: '',
});

const FormSchemaEditor = ({ fields = [], onChange }) => {
  const [expandedField, setExpandedField] = useState(null);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState(emptyField());
  const [optionInput, setOptionInput] = useState('');

  const addField = () => {
    if (!newField.label.trim()) return;
    const field = {
      ...newField,
      name: newField.name || newField.label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
    };
    onChange([...fields, field]);
    setNewField(emptyField());
    setShowAddField(false);
  };

  const updateField = (index, updates) => {
    const updated = [...fields];
    updated[index] = { ...updated[index], ...updates };
    onChange(updated);
  };

  const removeField = (index) => {
    onChange(fields.filter((_, i) => i !== index));
  };

  const moveField = (index, direction) => {
    const newFields = [...fields];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= newFields.length) return;
    [newFields[index], newFields[target]] = [newFields[target], newFields[index]];
    onChange(newFields);
  };

  const addOption = (fieldIndex) => {
    if (!optionInput.trim()) return;
    const field = fields[fieldIndex];
    const newOptions = [...(field.options || []), { label: optionInput.trim(), value: optionInput.trim().toLowerCase().replace(/\s+/g, '_') }];
    updateField(fieldIndex, { options: newOptions });
    setOptionInput('');
  };

  const removeOption = (fieldIndex, optIndex) => {
    const field = fields[fieldIndex];
    updateField(fieldIndex, { options: field.options.filter((_, i) => i !== optIndex) });
  };

  const renderFieldPreview = (field) => {
    const baseClass = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50";
    switch (field.type) {
      case 'textarea':
        return <textarea className={`${baseClass} resize-none`} rows={2} placeholder={field.placeholder || field.label} disabled />;
      case 'select':
        return (
          <select className={baseClass} disabled>
            <option>{field.placeholder || 'Select...'}</option>
            {field.options?.map((opt, i) => <option key={i} value={opt.value}>{opt.label}</option>)}
          </select>
        );
      case 'radio':
        return (
          <div className="flex flex-wrap gap-3 py-1">
            {field.options?.map((opt, i) => (
              <label key={i} className="flex items-center gap-1.5 text-sm text-gray-600">
                <input type="radio" disabled className="w-3.5 h-3.5" /> {opt.label}
              </label>
            ))}
            {(!field.options || field.options.length === 0) && <span className="text-xs text-gray-400">No options yet</span>}
          </div>
        );
      case 'checkbox':
        return (
          <div className="flex flex-wrap gap-3 py-1">
            {field.options?.map((opt, i) => (
              <label key={i} className="flex items-center gap-1.5 text-sm text-gray-600">
                <input type="checkbox" disabled className="w-3.5 h-3.5" /> {opt.label}
              </label>
            ))}
            {(!field.options || field.options.length === 0) && <label className="flex items-center gap-1.5 text-sm text-gray-600"><input type="checkbox" disabled className="w-3.5 h-3.5" /> {field.label}</label>}
          </div>
        );
      case 'date':
        return <input type="date" className={baseClass} disabled />;
      case 'file':
        return <input type="file" className={baseClass} disabled />;
      case 'currency':
        return <div className="flex items-center"><span className="px-3 py-2 border border-r-0 border-gray-200 rounded-l-lg bg-gray-100 text-sm text-gray-500">Rp</span><input type="number" className={`${baseClass} rounded-l-none flex-1`} placeholder={field.placeholder || '0'} disabled /></div>;
      case 'user':
        return <input type="text" className={baseClass} placeholder="Select user..." disabled />;
      case 'number':
        return <input type="number" className={baseClass} placeholder={field.placeholder || '0'} disabled />;
      default:
        return <input type="text" className={baseClass} placeholder={field.placeholder || field.label} disabled />;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-medium text-gray-700">Form Fields</h4>
          <p className="text-xs text-gray-400">{fields.length} field{fields.length !== 1 ? 's' : ''} defined</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddField(!showAddField)}
          className="text-sm text-purple-600 hover:text-purple-800 font-medium flex items-center gap-1"
        >
          <Plus size={14} /> Add Field
        </button>
      </div>

      {/* Existing Fields */}
      {fields.length > 0 && (
        <div className="space-y-2">
          {fields.map((field, index) => (
            <div key={field.id} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Field Header */}
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
                <GripVertical size={14} className="text-gray-300" />
                <span className="text-xs text-gray-400 w-5">{index + 1}</span>
                <span className="text-sm">{FIELD_TYPES.find(t => t.value === field.type)?.icon || '📝'}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-gray-700 truncate">{field.label || 'Untitled'}</span>
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                  <span className="text-xs text-gray-400 ml-2">({field.name})</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <button type="button" onClick={() => moveField(index, 'up')} disabled={index === 0} className="p-1 rounded hover:bg-gray-200 text-gray-400 disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => moveField(index, 'down')} disabled={index === fields.length - 1} className="p-1 rounded hover:bg-gray-200 text-gray-400 disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => setExpandedField(expandedField === index ? null : index)} className="p-1 rounded hover:bg-gray-200 text-gray-400">
                    {expandedField === index ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  <button type="button" onClick={() => removeField(index)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                </div>
              </div>

              {/* Field Config (expanded) */}
              {expandedField === index && (
                <div className="p-3 space-y-3 bg-white">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Label *</label>
                      <input type="text" value={field.label} onChange={(e) => updateField(index, { label: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="e.g. Item Name" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Field Name *</label>
                      <input type="text" value={field.name} onChange={(e) => updateField(index, { name: e.target.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm font-mono" placeholder="e.g. item_name" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
                      <select value={field.type} onChange={(e) => updateField(index, { type: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm">
                        {FIELD_TYPES.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Placeholder</label>
                      <input type="text" value={field.placeholder || ''} onChange={(e) => updateField(index, { placeholder: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="Hint text..." />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Help Text</label>
                      <input type="text" value={field.helpText || ''} onChange={(e) => updateField(index, { helpText: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="Additional info..." />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={field.required} onChange={(e) => updateField(index, { required: e.target.checked })} className="w-3.5 h-3.5 rounded border-gray-300" />
                    <span className="text-gray-600">Required field</span>
                  </label>

                  {/* Options for select/radio/checkbox */}
                  {['select', 'radio', 'checkbox'].includes(field.type) && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Options</label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {field.options?.map((opt, optIdx) => (
                          <span key={optIdx} className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs">
                            {opt.label}
                            <button type="button" onClick={() => removeOption(index, optIdx)} className="hover:text-red-500">×</button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input type="text" value={optionInput} onChange={(e) => setOptionInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addOption(index))} className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="Add option..." />
                        <button type="button" onClick={() => addOption(index)} className="px-2 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700">Add</button>
                      </div>
                    </div>
                  )}

                  {/* Preview */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Preview</label>
                    {renderFieldPreview(field)}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add New Field Form */}
      {showAddField && (
        <div className="border-2 border-dashed border-purple-200 rounded-lg p-4 space-y-3 bg-purple-50/30">
          <h4 className="text-sm font-medium text-purple-700 flex items-center gap-1"><Plus size={14} /> New Field</h4>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Label *</label>
              <input type="text" value={newField.label} onChange={(e) => setNewField({ ...newField, label: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="e.g. Item Name" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Field Name *</label>
              <input type="text" value={newField.name} onChange={(e) => setNewField({ ...newField, name: e.target.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm font-mono" placeholder="e.g. item_name" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
              <select value={newField.type} onChange={(e) => setNewField({ ...newField, type: e.target.value, options: ['select', 'radio', 'checkbox'].includes(e.target.value) ? [] : undefined })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm">
                {FIELD_TYPES.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Placeholder</label>
              <input type="text" value={newField.placeholder} onChange={(e) => setNewField({ ...newField, placeholder: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="Hint text..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Help Text</label>
              <input type="text" value={newField.helpText} onChange={(e) => setNewField({ ...newField, helpText: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="Additional info..." />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={newField.required} onChange={(e) => setNewField({ ...newField, required: e.target.checked })} className="w-3.5 h-3.5 rounded border-gray-300" />
            <span className="text-gray-600">Required field</span>
          </label>

          {/* Options for select/radio/checkbox */}
          {['select', 'radio', 'checkbox'].includes(newField.type) && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Options</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {newField.options?.map((opt, optIdx) => (
                  <span key={optIdx} className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs">
                    {opt.label}
                    <button type="button" onClick={() => setNewField({ ...newField, options: newField.options.filter((_, i) => i !== optIdx) })} className="hover:text-red-500">×</button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input type="text" value={optionInput} onChange={(e) => setOptionInput(e.target.value)} onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (optionInput.trim()) {
                      setNewField({ ...newField, options: [...(newField.options || []), { label: optionInput.trim(), value: optionInput.trim().toLowerCase().replace(/\s+/g, '_') }] });
                      setOptionInput('');
                    }
                  }
                }} className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-sm" placeholder="Add option (Enter)..." />
                <button type="button" onClick={() => {
                  if (optionInput.trim()) {
                    setNewField({ ...newField, options: [...(newField.options || []), { label: optionInput.trim(), value: optionInput.trim().toLowerCase().replace(/\s+/g, '_') }] });
                    setOptionInput('');
                  }
                }} className="px-2 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700">Add</button>
              </div>
            </div>
          )}

          {/* Preview */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Preview</label>
            {renderFieldPreview(newField)}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-purple-100">
            <button type="button" onClick={() => { setShowAddField(false); setNewField(emptyField()); setOptionInput(''); }} className="px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="button" onClick={addField} disabled={!newField.label.trim()} className="px-3 py-1.5 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 disabled:opacity-50 flex items-center gap-1"><Plus size={14} /> Add Field</button>
          </div>
        </div>
      )}

      {fields.length === 0 && !showAddField && (
        <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-lg">
          <Settings size={24} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm text-gray-400">No form fields defined</p>
          <p className="text-xs text-gray-300">Click "Add Field" to build your form</p>
        </div>
      )}
    </div>
  );
};

export default FormSchemaEditor;
