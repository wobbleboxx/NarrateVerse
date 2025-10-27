
import React from 'react';
import { useTranslation } from '../../hooks/useTranslation'; // Optional: if labels were to be passed as keys

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string; // Label is now expected to be pre-translated by the calling component
  error?: string; // Error messages can also be pre-translated
}

const InputComponent = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, name, error, className, ...props }, ref) => {
    // const { t } = useTranslation(); // Not strictly needed if label is pre-translated
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">
            {label} 
          </label>
        )}
        <input
          ref={ref} // Apply the forwarded ref here
          id={name}
          name={name}
          className={`w-full p-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-gray-100 placeholder-gray-400 ${error ? 'border-red-500' : ''} ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      </div>
    );
  }
);

InputComponent.displayName = 'InputComponent'; // Optional: for better debugging

export default React.memo(InputComponent);
