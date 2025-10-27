
import React, { useState, useEffect, useCallback } from 'react';
import { StoryOutputItem } from '../../types';
import Button from '../ui/Button';
import Textarea from '../ui/Textarea';
import Modal from '../ui/Modal'; // Import Modal
import { IconSparkles, IconPlus, IconTrash, IconStar } from '../../constants'; // Added IconStar
import { useTranslation } from '../../hooks/useTranslation';

interface StoryOutputDisplayProps {
  storyOutput: StoryOutputItem;
  onGetAiSuggestions: (story: StoryOutputItem, type: 'plot_points' | 'dialogue_helper' | 'pacing_control') => void;
  onSaveEdits: (updatedStory: StoryOutputItem) => void;
  onCloseDisplay: () => void;
  onAddVariation: (story: StoryOutputItem) => Promise<void>; 
  isLoadingAi: boolean; 
}

const StoryOutputDisplay: React.FC<StoryOutputDisplayProps> = ({ 
    storyOutput, 
    onGetAiSuggestions, 
    onSaveEdits, 
    onCloseDisplay,
    onAddVariation,
    isLoadingAi
}) => {
  const { t } = useTranslation();
  const [currentSelectedVariationIndex, setCurrentSelectedVariationIndex] = useState(0);
  const [editableVariations, setEditableVariations] = useState([...storyOutput.variations]);
  const [isRemoveVariationModalOpen, setIsRemoveVariationModalOpen] = useState(false);

  useEffect(() => {
    const newVariations = [...storyOutput.variations];
    setEditableVariations(newVariations);
    
    let initialIndex = storyOutput.selectedVariationIndex;
    if (typeof initialIndex !== 'number' || initialIndex < 0 || initialIndex >= newVariations.length) {
        initialIndex = 0;
    }
    setCurrentSelectedVariationIndex(initialIndex);

  }, [storyOutput]);

  const handleVariationChange = (index: number, text: string) => {
    const newVariations = [...editableVariations];
    newVariations[index] = text;
    setEditableVariations(newVariations);
  };

  const handleSave = () => {
    onSaveEdits({ 
        ...storyOutput, 
        variations: editableVariations,
        selectedVariationIndex: currentSelectedVariationIndex 
    });
  };

  const handleAddVariationClick = async () => {
    if (JSON.stringify(editableVariations) !== JSON.stringify(storyOutput.variations) || currentSelectedVariationIndex !== storyOutput.selectedVariationIndex) {
        // Save current edits including selected main variation before adding a new one
        onSaveEdits({
            ...storyOutput,
            variations: editableVariations,
            selectedVariationIndex: currentSelectedVariationIndex
        });
         // Pass the potentially updated storyOutput (with new selected index) to onAddVariation
        await onAddVariation({
            ...storyOutput,
            variations: editableVariations, // use locally edited text for context if needed by onAddVariation
            selectedVariationIndex: currentSelectedVariationIndex
        });
    } else {
      await onAddVariation(storyOutput);
    }
  };

  const requestRemoveCurrentVariation = () => {
    if (editableVariations.length <= 1) return; 
    setIsRemoveVariationModalOpen(true);
  };

  const confirmRemoveCurrentVariation = () => {
    if (editableVariations.length <= 1) return;

    const newVariations = editableVariations.filter((_, i) => i !== currentSelectedVariationIndex);
    setEditableVariations(newVariations); 

    let newSelectionIndex = currentSelectedVariationIndex;
    if (newSelectionIndex >= newVariations.length) {
      newSelectionIndex = Math.max(0, newVariations.length - 1);
    }
    setCurrentSelectedVariationIndex(newSelectionIndex);
    
    onSaveEdits({ ...storyOutput, variations: newVariations, selectedVariationIndex: newSelectionIndex });
    setIsRemoveVariationModalOpen(false);
  };


  const saveButtonText = t('storyOutputDisplay.saveEditsButton');
  const closeButtonText = t('storyOutputDisplay.closeButton');
  const addVariationText = t('storyOutputDisplay.addVariationButton');
  const removeVariationText = t('storyOutputDisplay.removeVariationButton');

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-xl">
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
            <h4 className="text-lg font-semibold text-gray-200">{t('storyOutputDisplay.variationsTitle')}</h4>
            <Button
                onClick={handleAddVariationClick}
                variant="secondary"
                size="sm"
                leftIcon={<IconPlus className="w-4 h-4" />}
                isLoading={isLoadingAi}
                aria-label={addVariationText}
            >
                {addVariationText}
            </Button>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-gray-700 pb-2 mb-3">
          {editableVariations.map((_, index) => (
            <Button
              key={index}
              onClick={() => setCurrentSelectedVariationIndex(index)}
              variant={currentSelectedVariationIndex === index ? 'primary' : 'secondary'}
              size="sm"
              className="mb-1"
              leftIcon={currentSelectedVariationIndex === index ? <IconStar className="w-3 h-3 mr-1.5 text-yellow-400" /> : undefined}
            >
              {t('storyOutputDisplay.variationButton', { index: index + 1 })}
            </Button>
          ))}
        </div>
        {editableVariations.length > 0 && currentSelectedVariationIndex < editableVariations.length ? (
            <Textarea
            value={editableVariations[currentSelectedVariationIndex] || ''}
            onChange={(e) => handleVariationChange(currentSelectedVariationIndex, e.target.value)}
            rows={15}
            className="bg-gray-850 border-gray-700 text-gray-100"
            aria-label={t('storyOutputDisplay.variationButton', { index: currentSelectedVariationIndex + 1 })}
            />
        ) : (
            <p className="text-gray-400 text-center py-4">{t('storyOutputDisplay.noVariationsExist')}</p>
        )}
      </div>
      
      <div 
        className="flex flex-wrap justify-end items-center gap-2 mb-4"
        aria-live="polite"
      >
         <Button 
            onClick={requestRemoveCurrentVariation}
            variant="danger"
            size="sm"
            leftIcon={<IconTrash className="w-4 h-4" />}
            disabled={editableVariations.length <= 1 || isLoadingAi}
            aria-label={removeVariationText}
          >
            {removeVariationText}
          </Button>
         <Button 
            onClick={onCloseDisplay} 
            variant="secondary" 
            size="sm"
            disabled={isLoadingAi}
            aria-label={closeButtonText}
          >
            {closeButtonText}
          </Button>
         <Button 
            onClick={handleSave} 
            variant="primary" 
            size="sm"
            disabled={isLoadingAi}
            aria-label={saveButtonText}
          >
            {saveButtonText}
          </Button> 
      </div>

      <div className="mt-4 pt-4 border-t border-gray-700">
        <h4 className="text-sm font-semibold uppercase text-gray-500 mb-2">{t('storyOutputDisplay.aiHelpersTitle')}</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
          <Button onClick={() => onGetAiSuggestions(storyOutput, 'plot_points')} size="sm" variant="ghost" leftIcon={<IconSparkles className="w-4 h-4" />} disabled={isLoadingAi}>{t('storyOutputDisplay.plotPointsButton')}</Button>
          <Button onClick={() => onGetAiSuggestions(storyOutput, 'dialogue_helper')} size="sm" variant="ghost" leftIcon={<IconSparkles className="w-4 h-4" />} disabled={isLoadingAi}>{t('storyOutputDisplay.dialogueHelperButton')}</Button>
          <Button onClick={() => onGetAiSuggestions(storyOutput, 'pacing_control')} size="sm" variant="ghost" leftIcon={<IconSparkles className="w-4 h-4" />} disabled={isLoadingAi}>{t('storyOutputDisplay.pacingControlButton')}</Button>
        </div>
      </div>

      {isRemoveVariationModalOpen && (
        <Modal
            isOpen={isRemoveVariationModalOpen}
            onClose={() => setIsRemoveVariationModalOpen(false)}
            title={t('storyOutputDisplay.confirmRemoveVariationTitle')}
        >
            <p className="text-gray-300 mb-6">{t('storyOutputDisplay.confirmRemoveVariationMessage', { index: currentSelectedVariationIndex + 1 })}</p>
            <div className="flex justify-end space-x-3">
                <Button onClick={() => setIsRemoveVariationModalOpen(false)} variant="secondary">{t('characterForm.cancelButton')}</Button>
                <Button onClick={confirmRemoveCurrentVariation} variant="danger" leftIcon={<IconTrash className="w-4 h-4"/>}>{t('characterCard.deleteButton')}</Button>
            </div>
        </Modal>
      )}
    </div>
  );
};

export default StoryOutputDisplay;