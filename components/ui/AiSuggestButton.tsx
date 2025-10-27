
import React, { useState } from 'react';
import { IconSparkles } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface AiSuggestButtonProps {
  onClick: () => Promise<void>;
  isProcessing?: boolean; // Controlled from parent for shared loading state
  className?: string;
  title?: string; // Title is expected to be pre-translated
}

const AiSuggestButton: React.FC<AiSuggestButtonProps> = ({ 
  onClick, 
  isProcessing, 
  className, 
  title // Title is now expected to be passed pre-translated by parent
}) => {
  const { t } = useTranslation();
  const [isLoadingInternal, setIsLoadingInternal] = useState(false);
  
  const isLoading = typeof isProcessing === 'boolean' ? isProcessing : isLoadingInternal;
  const displayTitle = title || t('aiSuggestButton.defaultTitle');

  const handleClick = async () => {
    if (typeof isProcessing !== 'boolean') { 
        setIsLoadingInternal(true);
    }
    try {
      await onClick();
    } catch (error) {
      console.error("AI Suggestion Error in Button:", error);
    } finally {
      if (typeof isProcessing !== 'boolean') {
        setIsLoadingInternal(false);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading}
      className={`p-1.5 text-indigo-400 hover:text-indigo-300 disabled:text-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:ring-offset-1 focus:ring-offset-gray-800 rounded-md ${className || ''}`}
      title={displayTitle}
      aria-label={displayTitle}
    >
      {isLoading ? (
        <svg className="animate-spin h-4 w-4 text-indigo-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
        <IconSparkles className="w-4 h-4" />
      )}
    </button>
  );
};

export default AiSuggestButton;
