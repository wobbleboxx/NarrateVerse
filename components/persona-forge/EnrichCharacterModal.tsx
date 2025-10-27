import React, { useState, useEffect, useCallback } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Textarea from '../ui/Textarea';
import { Character, Language, initialCharacterState } from '../../types';
import { useTranslation } from '../../hooks/useTranslation';
import { IconSparkles } from '../../constants';

type AIServiceType = {
  enrichCharacterFromText: (
    character: Character,
    text: string,
    language: Language
  ) => Promise<Partial<Character> | null>;
};

interface EnrichCharacterModalProps {
  isOpen: boolean;
  onClose: () => void;
  character: Character;
  onApplyUpdates: (characterId: string, updates: Partial<Character>) => Promise<void>;
  projectLanguage: Language;
  aiService: AIServiceType;
  isLoadingGlobal: boolean;
  setLoadingGlobal: (loading: boolean) => void;
  setGlobalError: (error: string | null) => void;
  globalError: string | null;
}

type Step = 'input' | 'review';

const EnrichCharacterModal: React.FC<EnrichCharacterModalProps> = ({
  isOpen,
  onClose,
  character,
  onApplyUpdates,
  projectLanguage,
  aiService,
  isLoadingGlobal,
  setLoadingGlobal,
  setGlobalError,
  globalError,
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('input');
  const [textToAnalyze, setTextToAnalyze] = useState('');
  const [suggestedUpdates, setSuggestedUpdates] = useState<Partial<Character> | null>(null);
  const [selectedUpdates, setSelectedUpdates] = useState<Partial<Character>>({});
  const [internalError, setInternalError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('input');
      setTextToAnalyze('');
      setSuggestedUpdates(null);
      setSelectedUpdates({});
      setInternalError(null);
      setGlobalError(null); // Clear global errors when modal opens
    }
  }, [isOpen, setGlobalError]);

  const handleAnalyzeText = async () => {
    if (!textToAnalyze.trim()) {
      setInternalError(t('enrichCharacterModal.errorNoText'));
      return;
    }
    setInternalError(null);
    setLoadingGlobal(true);
    setGlobalError(null);

    try {
      const updates = await aiService.enrichCharacterFromText(character, textToAnalyze, projectLanguage);
      if (updates && Object.keys(updates).length > 0) {
        setSuggestedUpdates(updates);
        // Pre-select all suggested updates by default
        setSelectedUpdates(JSON.parse(JSON.stringify(updates))); 
        setStep('review');
      } else {
        setInternalError(t('enrichCharacterModal.noUpdatesFound'));
        setStep('input'); // Stay on input if no updates
      }
    } catch (e: any) {
      setGlobalError(t('enrichCharacterModal.errorAnalyzingText', { message: e.message }));
      setInternalError(t('enrichCharacterModal.errorAnalyzingText', { message: e.message }));
    } finally {
      setLoadingGlobal(false);
    }
  };

  const handleToggleUpdate = (field: keyof Character, subField?: string) => {
    setSelectedUpdates(prev => {
      const newSelected = { ...prev };
      if (subField && suggestedUpdates && (suggestedUpdates as any)[field]) { // Handling nested objects
        if (!newSelected[field]) {
            (newSelected[field] as any) = {};
        }
        if ((newSelected[field] as any)[subField]) {
          delete (newSelected[field] as any)[subField];
          if (Object.keys((newSelected[field] as any)).length === 0) {
            delete newSelected[field];
          }
        } else {
          (newSelected[field] as any)[subField] = (suggestedUpdates as any)[field][subField];
        }
      } else if (suggestedUpdates && (suggestedUpdates as any)[field]) { // Handling top-level fields
        if (newSelected[field]) {
          delete newSelected[field];
        } else {
          (newSelected[field] as any) = (suggestedUpdates as any)[field];
        }
      }
      return newSelected;
    });
  };
  
  const isUpdateSelected = (field: keyof Character, subField?: string): boolean => {
    if (subField && selectedUpdates && (selectedUpdates as any)[field]) {
      return !!(selectedUpdates as any)[field][subField];
    }
    return !!selectedUpdates[field];
  };


  const handleConfirmApplyUpdates = async () => {
    if (Object.keys(selectedUpdates).length === 0) {
        setInternalError(t('enrichCharacterModal.errorNoUpdatesSelected'));
        return;
    }
    setInternalError(null);
    await onApplyUpdates(character.id, selectedUpdates);
    // onClose(); // Parent will handle closing on success
  };
  
  const getFieldName = (field: string, subField?: string): string => {
    if (subField) {
      // Try to find a more specific label like "characterForm.hairLabel"
      const specificKey = `characterForm.${subField}Label`;
      const translatedSpecific = t(specificKey);
      if (translatedSpecific !== specificKey) return translatedSpecific.replace('*','');

      // Fallback to a generic subfield name
      const subFieldFormatted = subField.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      return `${field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} - ${subFieldFormatted}`;
    }
     const generalKey = `characterForm.${field}Label`;
     const translatedGeneral = t(generalKey);
     if (translatedGeneral !== generalKey) return translatedGeneral.replace('*','');
    
    return field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  };

  const renderSuggestedUpdate = (field: string, value: any, parentField?: string) => {
    const fieldName = getFieldName(parentField || field, parentField ? field : undefined);
    let displayValue = value;
    if (Array.isArray(value)) {
      displayValue = value.join(', ');
    } else if (typeof value === 'object' && value !== null) {
      // Nested object - recurse
      return (
        <div key={field} className="pl-4 border-l border-gray-600">
            <p className="text-sm font-semibold text-gray-300 mt-1">{fieldName}</p>
             {Object.entries(value).map(([subKey, subValue]) =>
                renderSuggestedUpdate(subKey, subValue, field)
            )}
        </div>
      );
    } else if (typeof value === 'boolean') {
      displayValue = value ? t('boolean.true') : t('boolean.false');
    } else if (value === null || value === undefined || String(value).trim() === '') {
        displayValue = <i className="text-gray-500">{t('enrichCharacterModal.emptyValue')}</i>
    }

    return (
      <div key={parentField ? `${parentField}.${field}` : field} className="flex items-start space-x-2 py-2">
        <input
          type="checkbox"
          id={`update-${parentField ? `${parentField}.${field}` : field}`}
          checked={isUpdateSelected((parentField ? parentField : field) as keyof Character, parentField ? field : undefined)}
          onChange={() => handleToggleUpdate((parentField ? parentField : field) as keyof Character, parentField ? field : undefined)}
          className="mt-1 form-checkbox h-4 w-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
        />
        <label htmlFor={`update-${parentField ? `${parentField}.${field}` : field}`} className="flex-1">
          <span className="font-medium text-indigo-400">{fieldName}:</span>
          <div className="text-sm text-gray-200 bg-gray-750 p-2 rounded mt-1 whitespace-pre-wrap">{String(displayValue)}</div>
        </label>
      </div>
    );
  };


  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={step === 'input' ? t('enrichCharacterModal.title', { characterName: character.name }) : t('enrichCharacterModal.reviewTitle', { characterName: character.name })}
      size="lg"
    >
      {globalError && <p className="mb-3 text-sm text-red-400 bg-red-900 bg-opacity-30 p-2 rounded">{globalError}</p>}
      {internalError && <p className="mb-3 text-sm text-red-400 bg-red-900 bg-opacity-30 p-2 rounded">{internalError}</p>}

      {step === 'input' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-300">{t('enrichCharacterModal.inputStepDescription')}</p>
          <Textarea
            label={t('enrichCharacterModal.textInputLabel')}
            value={textToAnalyze}
            onChange={(e) => setTextToAnalyze(e.target.value)}
            rows={10}
            placeholder={t('enrichCharacterModal.textInputPlaceholder')}
            disabled={isLoadingGlobal}
            aria-label={t('enrichCharacterModal.textInputLabel')}
          />
          <div className="flex justify-end space-x-2 pt-3">
            <Button onClick={onClose} variant="secondary" disabled={isLoadingGlobal}>
              {t('characterForm.cancelButton')}
            </Button>
            <Button onClick={handleAnalyzeText} variant="primary" isLoading={isLoadingGlobal} leftIcon={<IconSparkles className="w-4 h-4"/>}>
              {t('enrichCharacterModal.analyzeButton')}
            </Button>
          </div>
        </div>
      )}

      {step === 'review' && suggestedUpdates && (
        <div className="space-y-4">
          <p className="text-sm text-gray-300">{t('enrichCharacterModal.reviewStepDescription')}</p>
          <div className="max-h-96 overflow-y-auto space-y-1 pr-2 bg-gray-850 p-3 rounded-md">
            {Object.entries(suggestedUpdates).map(([key, value]) =>
                renderSuggestedUpdate(key, value)
            )}
          </div>
          <div className="flex justify-end space-x-2 pt-3">
            <Button onClick={() => setStep('input')} variant="secondary" disabled={isLoadingGlobal}>
              {t('enrichCharacterModal.backButton')}
            </Button>
            <Button onClick={handleConfirmApplyUpdates} variant="primary" isLoading={isLoadingGlobal} disabled={Object.keys(selectedUpdates).length === 0}>
              {t('enrichCharacterModal.applyButton')}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default EnrichCharacterModal;