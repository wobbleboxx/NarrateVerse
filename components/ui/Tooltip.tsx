
import React, { useState, useRef, ReactNode } from 'react';

interface TooltipProps {
  text: string;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const Tooltip: React.FC<TooltipProps> = ({ text, children, position = 'top', className = '' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const showTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(true);
  };

  const hideTooltip = () => {
    timeoutRef.current = window.setTimeout(() => {
      setIsVisible(false);
    }, 150); // Small delay to allow moving mouse from trigger to tooltip
  };
  
  const handleTooltipInteractionEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  const handleTooltipInteractionLeave = () => {
     hideTooltip();
  };


  const getPositionClasses = () => {
    switch (position) {
      case 'bottom':
        return 'top-full left-1/2 -translate-x-1/2 mt-2';
      case 'left':
        return 'top-1/2 -translate-y-1/2 right-full mr-2';
      case 'right':
        return 'top-1/2 -translate-y-1/2 left-full ml-2';
      case 'top':
      default:
        return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
    }
  };

  return (
    <div 
      className={`relative inline-flex ${className}`}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
      tabIndex={0} // Make it focusable
    >
      {children}
      {isVisible && (
        <div
          role="tooltip"
          className={`absolute z-30 px-3 py-2 text-xs font-medium text-white bg-gray-900 rounded-lg shadow-sm opacity-95
                     whitespace-normal w-64 max-w-xs break-words
                     ${getPositionClasses()}`}
          onMouseEnter={handleTooltipInteractionEnter}
          onMouseLeave={handleTooltipInteractionLeave}
        >
          {text}
          <div 
            className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45
                       ${position === 'top' ? 'bottom-[-4px]' : ''}
                       ${position === 'bottom' ? 'top-[-4px]' : ''}
                       ${position === 'left' ? 'right-[-4px]' : ''} 
                       ${position === 'right' ? 'left-[-4px]' : ''}
                      `}
            style={
                position === 'left' ? { clipPath: 'polygon(0 0, 100% 50%, 0 100%)'} :
                position === 'right' ? { clipPath: 'polygon(100% 0, 0 50%, 100% 100%)'} :
                {} // Default for top/bottom uses square rotated
            }
            ></div>
        </div>
      )}
    </div>
  );
};

export default Tooltip;
