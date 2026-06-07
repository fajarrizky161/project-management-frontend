import React from 'react';

const DynamicForm = ({ fields = [], values = {}, onChange, disabled = false }) => {
  const handleChange = (fieldName, value) => {
    onChange({ ...values, [fieldName]: value });
  };

  const renderField = (field) => {
    const value = values[field.name] ?? field.defaultValue ?? '';
    const baseInputClass = `w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none ${
      disabled ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : 'border-gray-300'
    }`;

    const label = (
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {field.label || field.name}
        {field.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    );

    const helpText = field.helpText && <p className="text-xs text-gray-400 mt-1">{field.helpText}</p>;

    switch (field.type) {
      case 'textarea':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <textarea
              value={value}
              onChange={(e) => handleChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              rows={3}
              className={baseInputClass}
            />
            {helpText}
          </div>
        );

      case 'number':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <input
              type="number"
              value={value}
              onChange={(e) => handleChange(field.name, e.target.value)}
              placeholder={field.placeholder || '0'}
              disabled={disabled}
              className={baseInputClass}
            />
            {helpText}
          </div>
        );

      case 'currency':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <div className="flex">
              <span className="px-3 py-2 border border-r-0 border-gray-300 rounded-l-lg bg-gray-100 text-sm text-gray-500">Rp</span>
              <input
                type="number"
                value={value}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={field.placeholder || '0'}
                disabled={disabled}
                className={`${baseInputClass} rounded-l-none flex-1`}
              />
            </div>
            {helpText}
          </div>
        );

      case 'select':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <select
              value={value}
              onChange={(e) => handleChange(field.name, e.target.value)}
              disabled={disabled}
              className={baseInputClass}
            >
              <option value="">{field.placeholder || 'Select...'}</option>
              {field.options?.map((opt, i) => (
                <option key={i} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {helpText}
          </div>
        );

      case 'radio':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <div className="flex flex-wrap gap-4 py-1">
              {field.options?.map((opt, i) => (
                <label key={i} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input
                    type="radio"
                    name={field.name}
                    value={opt.value}
                    checked={value === opt.value}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    disabled={disabled}
                    className="w-4 h-4 text-blue-600"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
            {helpText}
          </div>
        );

      case 'checkbox':
        if (field.options && field.options.length > 0) {
          const checkedValues = Array.isArray(value) ? value : [];
          return (
            <div key={field.id} className="space-y-1">
              {label}
              <div className="flex flex-wrap gap-4 py-1">
                {field.options.map((opt, i) => (
                  <label key={i} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      value={opt.value}
                      checked={checkedValues.includes(opt.value)}
                      onChange={(e) => {
                        const newVals = e.target.checked
                          ? [...checkedValues, opt.value]
                          : checkedValues.filter(v => v !== opt.value);
                        handleChange(field.name, newVals);
                      }}
                      disabled={disabled}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              {helpText}
            </div>
          );
        }
        return (
          <div key={field.id} className="space-y-1">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={!!value}
                onChange={(e) => handleChange(field.name, e.target.checked)}
                disabled={disabled}
                className="w-4 h-4 text-blue-600 rounded"
              />
              {field.label || field.name}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            {helpText}
          </div>
        );

      case 'date':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <input
              type="date"
              value={value}
              onChange={(e) => handleChange(field.name, e.target.value)}
              disabled={disabled}
              className={baseInputClass}
            />
            {helpText}
          </div>
        );

      case 'file':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <input
              type="file"
              onChange={(e) => handleChange(field.name, e.target.files?.[0]?.name || '')}
              disabled={disabled}
              className={baseInputClass}
            />
            {helpText}
          </div>
        );

      case 'user':
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <input
              type="text"
              value={value}
              onChange={(e) => handleChange(field.name, e.target.value)}
              placeholder={field.placeholder || 'Select user...'}
              disabled={disabled}
              className={baseInputClass}
            />
            {helpText}
          </div>
        );

      default: // text
        return (
          <div key={field.id} className="space-y-1">
            {label}
            <input
              type="text"
              value={value}
              onChange={(e) => handleChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              className={baseInputClass}
            />
            {helpText}
          </div>
        );
    }
  };

  if (!fields || fields.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        No form fields defined for this step
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {fields.map(renderField)}
    </div>
  );
};

export default DynamicForm;
