
import React, { SelectHTMLAttributes } from 'react';
// import { useTranslation } from '../../hooks/useTranslation'; // Optional

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string; // Label is expected to be pre-translated
  error?: string;
  options: { value: string; label: string }[]; // Option labels are expected to be pre-translated
  placeholder?: string; // Placeholder is expected to be pre-translated
}

const Select: React.FC<SelectProps> = ({ label, name, error, options, className, placeholder, ...props }) => {
  // const { t } = useTranslation(); // Not strictly needed here
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">
          {label}
        </label>
      )}
      <select
        id={name}
        name={name}
        className={`w-full p-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-gray-100 ${error ? 'border-red-500' : ''} ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
};

export default Select;
