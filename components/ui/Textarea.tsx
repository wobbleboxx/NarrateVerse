
import React from 'react';
// import { useTranslation } from '../../hooks/useTranslation'; // Optional

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string; // Label is expected to be pre-translated
  error?: string; // Error messages can also be pre-translated
}

const TextareaComponent: React.FC<TextareaProps> = ({ label, name, error, className, ...props }) => {
  // const { t } = useTranslation(); // Not strictly needed if label is pre-translated
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">
          {label}
        </label>
      )}
      <textarea
        id={name}
        name={name}
        rows={4}
        className={`w-full p-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-gray-100 placeholder-gray-400 ${error ? 'border-red-500' : ''} ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
};

export default React.memo(TextareaComponent);
