
import React, { useState, useEffect, useContext, useCallback, useRef }  from 'react';
import { Location, LocationType, initialLocationState } from '../../types';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Select from '../ui/Select'; 
import Modal from '../ui/Modal'; // Added import
import AiSuggestButton from '../ui/AiSuggestButton';
import { ProjectContext } from '../../contexts/ProjectContext';
import { LOCATION_TYPES, IconSparkles } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface LocationFormProps {
  isOpen: boolean;
  onClose: () => void;
  location: Location | null; 
  onSave: (location: Location) => void;
  onSuggestField: (fieldPath: string, currentFormData: Location, fieldLabel: string) => Promise<string | null>;
  onPrefillForm: () => Promise<Partial<Location> | null>;
  isLoadingAi: boolean;
  aiError: string | null;
  isNewLocationInstance: boolean;
}

interface FieldWithSuggestProps {
  labelKey: string;
  fieldPath: string;
  children: React.ReactNode;
  className?: string;
  onMakeSuggestion: (fieldPath: string, fieldLabelKey: string) => Promise<void>;
  isLoadingAi: boolean;
}

const FieldWithSuggestComponent: React.FC<FieldWithSuggestProps> = ({
  labelKey, fieldPath, children, className, onMakeSuggestion, isLoadingAi,
}) => {
  const { t } = useTranslation();
  const handleAISuggestClick = useCallback(async () => {
    await onMakeSuggestion(fieldPath, labelKey);
  }, [onMakeSuggestion, fieldPath, labelKey]);

  return (
    <div className={`w-full ${className || ''}`}>
      <div className="flex justify-between items-center mb-1">
        <label htmlFor={fieldPath} className="block text-sm font-medium text-gray-300">
          {t(labelKey)}
        </label>
        <AiSuggestButton
          onClick={handleAISuggestClick}
          isProcessing={isLoadingAi}
          title={t('aiSuggestButton.title', { label: t(labelKey).replace('*','') })}
        />
      </div>
      {children}
    </div>
  );
};
const FieldWithSuggest = React.memo(FieldWithSuggestComponent);
FieldWithSuggest.displayName = 'FieldWithSuggestLocation';

const LocationForm: React.FC<LocationFormProps> = ({ 
    isOpen, onClose, location, onSave,
    onSuggestField, onPrefillForm, isLoadingAi, aiError, isNewLocationInstance
}) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<Location>(
    location || { ...initialLocationState, id: `loc-new-${Date.now()}`, mapImageUrl: '', moodBoardUrls: [] }
  );
  
  const { setError: setGlobalError } = useContext(ProjectContext);
  const formDataRef = useRef(formData);

  const [showCustomTypeInput, setShowCustomTypeInput] = useState(false);
  const [customTypeText, setCustomTypeText] = useState('');

  useEffect(() => {
      formDataRef.current = formData;
  }, [formData]);

  useEffect(() => {
    if (isOpen) {
        if (location) {
            const loadedType = location.type;
            const isTypeCustom = typeof loadedType === 'string' &&
                                 loadedType.trim() !== '' &&
                                 !Object.values(LocationType).includes(loadedType as LocationType);
            
            setFormData(JSON.parse(JSON.stringify(location))); 
            setShowCustomTypeInput(isTypeCustom);
            setCustomTypeText(isTypeCustom ? (loadedType || '') : '');
        } else {
            setFormData({ ...initialLocationState, id: `loc-new-${Date.now()}`, mapImageUrl: '', moodBoardUrls: [] });
            setShowCustomTypeInput(false);
            setCustomTypeText('');
        }
    }
  }, [location, isOpen]);

  const updateFieldState = useCallback((fieldPath: string, value: any) => {
    setFormData(prev => {
        const keys = fieldPath.split('.');
        let newState = { ...prev }; 
        let currentLevel: any = newState;
        keys.forEach((key, index) => {
            if (index === keys.length - 1) {
                currentLevel[key] = value;
            } else {
                if (!currentLevel[key] || typeof currentLevel[key] !== 'object') {
                    currentLevel[key] = {};
                }
                currentLevel[key] = { ...currentLevel[key] };
                currentLevel = currentLevel[key];
            }
        });
        return newState;
    });
  }, []);
  
  const handleStdInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
     const { name, value } = e.target;
     updateFieldState(name, value);
  }, [updateFieldState]);

  const handleTagChange = useCallback((fieldPath: string, value: string) => {
     updateFieldState(fieldPath, value.split(',').map(tag => tag.trim()).filter(tag => tag));
  }, [updateFieldState]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!formDataRef.current.name.trim()) {
        setGlobalError(t('locationForm.nameRequiredError'));
        return;
    }
    onSave(formDataRef.current); 
    setGlobalError(null); 
  }, [onSave, setGlobalError, t]);

  const handleTypeSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_type_') {
      setShowCustomTypeInput(true);
      updateFieldState('type', customTypeText);
    } else {
      setShowCustomTypeInput(false);
      updateFieldState('type', selectedValue as LocationType);
    }
  }, [customTypeText, updateFieldState]);

  const handleCustomTypeInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomTypeText(newCustomText);
    if (showCustomTypeInput) {
      updateFieldState('type', newCustomText);
    }
  }, [showCustomTypeInput, updateFieldState]);

  const stableMakeSuggestion = useCallback(
    async (fieldPath: string, fieldLabelKey: string) => {
        const fieldLabel = t(fieldLabelKey);
        const suggestion = await onSuggestField(fieldPath, formDataRef.current, fieldLabel);
        if (suggestion !== null) {
            if (fieldPath === "keyFeatures") {
                handleTagChange(fieldPath, suggestion);
            } else if (fieldPath === "type") {
                 const knownType = (Object.values(LocationType) as string[]).find(
                    typeVal => t(`enums.LocationType.${typeVal.replace(/\s/g, '').replace(/\//g, '')}`) === suggestion || typeVal === suggestion
                 );
                 if (knownType) {
                     updateFieldState('type', knownType as LocationType);
                     setShowCustomTypeInput(false);
                     setCustomTypeText('');
                 } else {
                     setCustomTypeText(suggestion);
                     updateFieldState('type', suggestion);
                     setShowCustomTypeInput(true);
                 }
            } else {
                updateFieldState(fieldPath, suggestion);
            }
        }
    },
    [onSuggestField, t, handleTagChange, updateFieldState] 
  );
  
 const handleInternalPrefill = useCallback(async () => {
      const prefillData = await onPrefillForm();
      if (prefillData) {
          setFormData(prev => {
              let newForm = { ...prev, ...prefillData };
              newForm.sensoryDetails = { ...(prev.sensoryDetails || initialLocationState.sensoryDetails), ...(prefillData.sensoryDetails || {}) };
              
              if (prefillData.type) {
                const loadedType = prefillData.type;
                const isTypeCustom = typeof loadedType === 'string' && loadedType.trim() !== '' && !Object.values(LocationType).includes(loadedType as LocationType);
                newForm.type = loadedType;
                setShowCustomTypeInput(isTypeCustom);
                setCustomTypeText(isTypeCustom ? (loadedType || '') : '');
              }
              if (prefillData.keyFeatures) {
                  newForm.keyFeatures = Array.isArray(prefillData.keyFeatures) 
                                        ? prefillData.keyFeatures 
                                        : String(prefillData.keyFeatures).split(',').map(kf => kf.trim()).filter(kf => kf);
              } else {
                  newForm.keyFeatures = newForm.keyFeatures || [];
              }
              return newForm;
          });
      }
  }, [onPrefillForm]);
  
  const renderSection = useCallback((titleKey: string, children: React.ReactNode) => (
    <div className="mb-6 p-4 bg-gray-750 rounded-md border border-gray-700">
        <h3 className="text-lg font-semibold text-indigo-300 mb-3">{t(titleKey)}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
            {children}
        </div>
    </div>
  ), [t]);

  const locationTypeSelectOptions = [
    ...LOCATION_TYPES.map(lt => ({ value: lt, label: t(`enums.LocationType.${lt.replace(/\s/g, '').replace(/\//g, '')}`) })),
    { value: '_custom_type_', label: t('projectSettings.customOptionLabel') },
  ];

  const getLocationTypeSelectValue = () => {
    if (showCustomTypeInput) return '_custom_type_';
    if (formData.type && LOCATION_TYPES.includes(formData.type as LocationType)) {
      return formData.type;
    }
     if (formData.type && !LOCATION_TYPES.includes(formData.type as LocationType) && typeof formData.type === 'string' && formData.type.trim() !== '') {
        return '_custom_type_'; 
    }
    return LocationType.Region; 
  };

  const showInternalPrefillButton = isNewLocationInstance && !location;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isNewLocationInstance ? t('locationForm.createTitle') : t('locationForm.editTitle')} size="xl">
      <form onSubmit={handleSubmit} className="space-y-1 max-h-[75vh] overflow-y-auto pr-3">
        {showInternalPrefillButton && (
            <div className="my-4">
                <Button type="button" onClick={handleInternalPrefill} leftIcon={<IconSparkles className="w-4 h-4" />} variant="secondary" isLoading={isLoadingAi}>
                    {t('locationForm.prefillButton')}
                </Button>
            </div>
        )}
        {aiError && <p className="my-2 text-xs text-red-400 bg-red-900 bg-opacity-20 p-2 rounded">{aiError.startsWith('AI Error') ? aiError : t('app.error') + ": " + aiError}</p>}

        {renderSection("locationForm.foundationTitle", <>
            <FieldWithSuggest labelKey="locationForm.nameLabel" fieldPath="name" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi} className="md:col-span-2"><Input name="name" value={formData.name} onChange={handleStdInputChange} required placeholder={t('locationForm.nameLabel').replace('*','')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="locationForm.descriptionLabel" fieldPath="description" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi} className="md:col-span-2"><Textarea name="description" value={formData.description} onChange={handleStdInputChange} rows={3} placeholder={t('locationForm.descriptionPlaceholder')} /></FieldWithSuggest>
            
            <div>
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="typeSelect" className="block text-sm font-medium text-gray-300">
                  {t('locationForm.typeLabel')}
                </label>
                <AiSuggestButton
                  onClick={() => stableMakeSuggestion('type', 'locationForm.typeLabel')}
                  isProcessing={isLoadingAi}
                  title={t('aiSuggestButton.title', { label: t('locationForm.typeLabel') })}
                />
              </div>
              <Select
                id="typeSelect"
                name="typeSelect"
                value={getLocationTypeSelectValue()}
                onChange={handleTypeSelectChange}
                options={locationTypeSelectOptions}
                placeholder={t('projectSettings.selectPlaceholder')} 
              />
              {showCustomTypeInput && (
                <Input
                  label={t('locationForm.customTypeLabel')}
                  name="customType"
                  value={customTypeText}
                  onChange={handleCustomTypeInputChange}
                  placeholder={t('locationForm.customTypePlaceholder')}
                  className="mt-2"
                />
              )}
            </div>
            <FieldWithSuggest labelKey="locationForm.eraLabel" fieldPath="era" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="era" value={formData.era || ''} onChange={handleStdInputChange} placeholder={t('locationForm.eraPlaceholder')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="locationForm.atmosphereLabel" fieldPath="atmosphere" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi} className="md:col-span-2"><Input name="atmosphere" value={formData.atmosphere || ''} onChange={handleStdInputChange} placeholder={t('locationForm.atmospherePlaceholder')} /></FieldWithSuggest>
        </>)}

        {renderSection("locationForm.detailsTitle", <>
            <FieldWithSuggest labelKey="locationForm.keyFeaturesLabel" fieldPath="keyFeatures" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi} className="md:col-span-2"><Input name="keyFeatures" value={formData.keyFeatures?.join(', ') || ''} onChange={(e) => handleTagChange('keyFeatures', e.target.value)} placeholder={t('locationForm.keyFeaturesPlaceholder')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="locationForm.significanceLabel" fieldPath="significance" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi} className="md:col-span-2"><Textarea name="significance" value={formData.significance || ''} onChange={handleStdInputChange} rows={2} placeholder={t('locationForm.significancePlaceholder')} /></FieldWithSuggest>
        </>)}
        
        {renderSection("locationForm.sensoryDetailsTitle", <>
            <FieldWithSuggest labelKey="locationForm.sightLabel" fieldPath="sensoryDetails.sight" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="sensoryDetails.sight" value={formData.sensoryDetails?.sight || ''} onChange={handleStdInputChange} placeholder={t('locationForm.sightPlaceholder')} rows={2}/></FieldWithSuggest>
            <FieldWithSuggest labelKey="locationForm.soundLabel" fieldPath="sensoryDetails.sound" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="sensoryDetails.sound" value={formData.sensoryDetails?.sound || ''} onChange={handleStdInputChange} placeholder={t('locationForm.soundPlaceholder')} rows={2} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="locationForm.smellLabel" fieldPath="sensoryDetails.smell" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="sensoryDetails.smell" value={formData.sensoryDetails?.smell || ''} onChange={handleStdInputChange} placeholder={t('locationForm.smellPlaceholder')} rows={2} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="locationForm.touchLabel" fieldPath="sensoryDetails.touch" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="sensoryDetails.touch" value={formData.sensoryDetails?.touch || ''} onChange={handleStdInputChange} placeholder={t('locationForm.touchPlaceholder')} rows={2} /></FieldWithSuggest>
        </>)}


        <div className="mt-6 flex justify-end space-x-3 pt-4 border-t border-gray-700 sticky bottom-0 bg-gray-800 pb-4 z-10">
          <Button type="button" onClick={onClose} variant="secondary">{t('locationForm.cancelButton')}</Button>
          <Button type="submit" variant="primary" isLoading={isLoadingAi && !location}>{t('locationForm.saveButton')}</Button>
        </div>
      </form>
    </Modal>
  );
};

export default LocationForm;
