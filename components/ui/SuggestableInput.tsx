import React, { useState, useEffect, useRef, useCallback } from 'react';
import Input from './Input'; 
import { useTranslation } from '../../hooks/useTranslation';

interface SuggestableInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'onFocus' | 'onBlur'> {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  suggestionsSource?: string[];
  error?: string;
  name: string;
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
}

const SuggestableInput: React.FC<SuggestableInputProps> = ({
  label,
  value,
  onChange,
  suggestionsSource = [],
  error,
  name,
  className,
  onFocus: parentOnFocus, // Renamed to avoid conflict
  onBlur: parentOnBlur,   // Renamed to avoid conflict
  ...props
}) => {
  const { t } = useTranslation();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Used to prevent onBlur from hiding suggestions when a suggestion is clicked
  const mouseDownOnSuggestion = useRef(false);


  const updateFilteredSuggestionsInternal = useCallback(() => {
    const lowerValue = value.toLowerCase();
    if (!showSuggestions || !suggestionsSource) {
      setFilteredSuggestions([]);
      return;
    }
    if (!lowerValue && suggestionsSource.length > 0) { // Show top 5 if value is empty but focused/shown
      setFilteredSuggestions(suggestionsSource.slice(0, 5));
      return;
    }
    const newFiltered = suggestionsSource
      .filter(s => s.toLowerCase().includes(lowerValue))
      .slice(0, 5);
    setFilteredSuggestions(newFiltered);
  }, [value, showSuggestions, suggestionsSource]);

  useEffect(() => {
    updateFilteredSuggestionsInternal();
  }, [value, showSuggestions, suggestionsSource, updateFilteredSuggestionsInternal]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    if (!showSuggestions) {
      setShowSuggestions(true);
    }
    setActiveIndex(-1);
  }, [onChange, showSuggestions]);

  const handleSuggestionClick = useCallback((suggestion: string) => {
    onChange(suggestion);
    setShowSuggestions(false);
    setActiveIndex(-1);
    // inputRef.current?.focus(); // Re-focusing might be desired or not, depending on UX. Let's remove for now to see if it helps with focus issues.
  }, [onChange]);

  const handleInputFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    setShowSuggestions(true);
    // updateFilteredSuggestionsInternal(); // Called by useEffect on showSuggestions change
    if (parentOnFocus) {
      parentOnFocus(e);
    }
  }, [parentOnFocus]);
  
  const handleInputBlur = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    // If the mouse is down on a suggestion, don't hide the list yet.
    // The click handler for the suggestion will hide it.
    if (!mouseDownOnSuggestion.current) {
      setShowSuggestions(false);
    }
    if (parentOnBlur) {
      parentOnBlur(e);
    }
  }, [parentOnBlur]);

  const handleSuggestionMouseDown = useCallback(() => {
    mouseDownOnSuggestion.current = true;
  }, []);

  const handleSuggestionMouseUp = useCallback(() => {
    mouseDownOnSuggestion.current = false;
  }, []);


  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && filteredSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % filteredSuggestions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + filteredSuggestions.length) % filteredSuggestions.length);
      } else if (e.key === 'Enter' && activeIndex >= 0) {
        e.preventDefault();
        handleSuggestionClick(filteredSuggestions[activeIndex]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
    }
  }, [showSuggestions, filteredSuggestions, activeIndex, handleSuggestionClick]);


  return (
    <div className={`relative w-full ${className || ''}`} ref={wrapperRef}>
      <Input
        ref={inputRef}
        label={label}
        name={name}
        value={value}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onBlur={handleInputBlur}
        onKeyDown={handleKeyDown}
        error={error}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showSuggestions && filteredSuggestions.length > 0}
        aria-controls={name + '-suggestions'}
        {...props}
      />
      {showSuggestions && filteredSuggestions.length > 0 && (
        <ul 
            id={name + '-suggestions'}
            role="listbox"
            className="absolute z-20 w-full bg-gray-700 border border-gray-600 rounded-md mt-1 max-h-60 overflow-y-auto shadow-lg"
        >
          {filteredSuggestions.map((suggestion, index) => (
            <li
              key={suggestion + index}
              id={`${name}-suggestion-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={`px-3 py-2 cursor-pointer hover:bg-indigo-500 text-gray-100
                ${index === activeIndex ? 'bg-indigo-600' : ''}
              `}
              onMouseDown={handleSuggestionMouseDown} // Prevent blur before click
              onMouseUp={handleSuggestionMouseUp}     // Reset flag
              onClick={() => handleSuggestionClick(suggestion)} // Use onClick for actual selection
            >
              {suggestion}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default React.memo(SuggestableInput);