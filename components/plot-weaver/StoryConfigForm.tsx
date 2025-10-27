
import React, { useState, ChangeEvent, useEffect, useCallback, useRef } from 'react';
import { StoryConfig, Character, StoryLengthScope, StoryOutputItem, Location } from '../../types';
import Button from '../ui/Button';
import SuggestableInput from '../ui/SuggestableInput';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Modal from '../ui/Modal';
import AiSuggestButton from '../ui/AiSuggestButton';
import Select from '../ui/Select'; 
import { STORY_LENGTH_SCOPES, IconSparkles } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface StoryConfigFormProps {
  isOpen: boolean;
  onClose: () => void;
  characters: Character[];
  locations: Location[]; 
  onGenerate: (config: StoryConfig) => void;
  onSuggestField: (fieldPath: string, currentFormData: StoryConfig, fieldLabel: string) => Promise<string | null>;
  onPrefillForm: () => Promise<Partial<StoryConfig> | null>;
  isLoadingAi: boolean;
  aiError: string | null;
  storyBeingModified?: StoryOutputItem | null;
  modalTitle: string;
}

const safeStoryLengthScopes = Array.isArray(STORY_LENGTH_SCOPES) && STORY_LENGTH_SCOPES.length > 0 
  ? STORY_LENGTH_SCOPES 
  : [StoryLengthScope.Logline, StoryLengthScope.Synopsis, StoryLengthScope.ShortScene]; 

const initialConfig: StoryConfig = {
  title: '',
  characters: [], // Now string[]
  locationIds: [], 
  genre: [], 
  lengthScope: safeStoryLengthScopes[0], 
  themes: '',
  settingSnippet: '',
  conflictPrompts: '',
  plotArchetype: '',
};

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
    await onMakeSuggestion(fieldPath, labelKey.replace('*',''));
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
FieldWithSuggest.displayName = 'FieldWithSuggestStory';


const StoryConfigForm: React.FC<StoryConfigFormProps> = ({
    isOpen, onClose, characters, locations, onGenerate, 
    onSuggestField, onPrefillForm, isLoadingAi, aiError,
    storyBeingModified, modalTitle 
}) => {
  const { t } = useTranslation();
  const [config, setConfig] = useState<StoryConfig>(initialConfig);
  const [storyCharacterIds, setStoryCharacterIds] = useState<string[]>([]); // Changed to string[]
  const [storyLocationIds, setStoryLocationIds] = useState<string[]>([]); 

  const [tempCharacterName, setTempCharacterName] = useState('');
  const [tempLocationName, setTempLocationName] = useState(''); 
  const configRef = useRef(config);

  const [showCustomLengthScopeInput, setShowCustomLengthScopeInput] = useState(false);
  const [customLengthScopeText, setCustomLengthScopeText] = useState('');


  useEffect(() => {
      configRef.current = config;
  }, [config]);

  useEffect(() => {
    if (isOpen) {
        if (storyBeingModified) {
            const modifiedConfig = JSON.parse(JSON.stringify(storyBeingModified.config));
            setConfig(modifiedConfig);
            setStoryCharacterIds(JSON.parse(JSON.stringify(storyBeingModified.config.characters || []))); // Already string[]
            setStoryLocationIds(JSON.parse(JSON.stringify(storyBeingModified.config.locationIds || []))); 
            
            const modifiedLengthScope = storyBeingModified.config.lengthScope;
            const isModifiedLengthScopeCustom = typeof modifiedLengthScope === 'string' &&
                                              modifiedLengthScope.trim() !== '' &&
                                              !safeStoryLengthScopes.includes(modifiedLengthScope as StoryLengthScope);
            setShowCustomLengthScopeInput(isModifiedLengthScopeCustom);
            setCustomLengthScopeText(isModifiedLengthScopeCustom ? modifiedLengthScope : '');

        } else {
            const newInitialConfig = JSON.parse(JSON.stringify(initialConfig));
            setConfig(newInitialConfig);
            setStoryCharacterIds([]);
            setStoryLocationIds([]); 
            const initialLengthScopeValue = newInitialConfig.lengthScope;
            const isInitialLengthScopeCustom = typeof initialLengthScopeValue === 'string' &&
                                          initialLengthScopeValue.trim() !== '' &&
                                          !safeStoryLengthScopes.includes(initialLengthScopeValue as StoryLengthScope);
            setShowCustomLengthScopeInput(isInitialLengthScopeCustom);
            setCustomLengthScopeText(isInitialLengthScopeCustom ? initialLengthScopeValue : '');
        }
        setTempCharacterName('');
        setTempLocationName(''); 
    }
  }, [isOpen, storyBeingModified]);

  const updateFieldState = useCallback((fieldPath: string, value: any) => {
    setConfig(prev => ({ ...prev, [fieldPath]: value }));
  }, []);

  const handleStdInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    updateFieldState(name, value);
  }, [updateFieldState]);

  const handleAddCharacterToStory = useCallback(() => {
    const charToAdd = characters.find(c => c.name === tempCharacterName);
    if (charToAdd && !storyCharacterIds.includes(charToAdd.id)) {
      setStoryCharacterIds(prev => [...prev, charToAdd.id]); // Add only ID
      setTempCharacterName('');
    } else if (!charToAdd) {
        alert(t('storyConfigForm.selectCharacterError') + " - " + t('characterForm.unknownCharacter'));
    }
  }, [characters, tempCharacterName, storyCharacterIds, t]);

  const handleRemoveCharacterFromStory = useCallback((charId: string) => {
    setStoryCharacterIds(prev => prev.filter(id => id !== charId)); // Filter by ID
  }, []);

  const handleAddLocationToStory = useCallback(() => { 
    const locToAdd = locations.find(l => l.name === tempLocationName);
    if (locToAdd && !storyLocationIds.includes(locToAdd.id)) {
      setStoryLocationIds(prev => [...prev, locToAdd.id]);
      setTempLocationName('');
    } else if (!locToAdd) {
        alert(t('storyConfigForm.selectLocationError') + " - " + t('locationForm.unknownLocation'));
    }
  }, [locations, tempLocationName, storyLocationIds, t]);

  const handleRemoveLocationFromStory = useCallback((locId: string) => { 
    setStoryLocationIds(prev => prev.filter(id => id !== locId));
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (storyCharacterIds.length === 0) {
        alert(t('storyConfigForm.selectCharacterError'));
        return;
    }
    const configForGeneration: StoryConfig = {
        ...configRef.current,
        characters: storyCharacterIds,
        locationIds: storyLocationIds 
    };
    onGenerate(configForGeneration);
  }, [storyCharacterIds, storyLocationIds, onGenerate, t]); 

  const stableMakeSuggestion = useCallback(
    async (fieldPath: string, fieldLabelKey: string) => {
        const fieldLabel = t(fieldLabelKey);
        const suggestion = await onSuggestField(fieldPath, configRef.current, fieldLabel);
        if (suggestion !== null) {
            // Note: AI suggestion for 'lengthScope' is removed, so this path won't be hit for it.
            updateFieldState(fieldPath, suggestion);
        }
    },
    [onSuggestField, t, updateFieldState]
  );

  const handlePrefill = useCallback(async () => {
      const prefillData = await onPrefillForm();
      if (prefillData) {
          setConfig(prev => {
              let newConfig = { ...prev, ...prefillData };
              if (prefillData.lengthScope) {
                const prefilledLengthScope = prefillData.lengthScope;
                const isCustom = typeof prefilledLengthScope === 'string' &&
                                 prefilledLengthScope.trim() !== '' &&
                                 !safeStoryLengthScopes.includes(prefilledLengthScope as StoryLengthScope);
                newConfig.lengthScope = prefilledLengthScope;
                setShowCustomLengthScopeInput(isCustom);
                setCustomLengthScopeText(isCustom ? prefilledLengthScope : '');
              } else {
                  setShowCustomLengthScopeInput(false);
                  setCustomLengthScopeText('');
              }
              return newConfig;
          });
           if (!storyBeingModified) {
              setStoryCharacterIds(prefillData.characters || []); 
              setStoryLocationIds(prefillData.locationIds || []); 
           }
      }
  }, [onPrefillForm, storyBeingModified]);


  const characterNameSuggestions = characters.map(c => c.name);
  const locationNameSuggestions = locations.map(l => l.name); 

  const lengthScopeSelectOptions = [
    ...safeStoryLengthScopes.map(scope => ({ value: scope, label: t(`enums.StoryLengthScope.${scope.replace(/-/g, '').replace(/\s+/g, '')}`) })),
    { value: '_custom_length_scope_', label: t('projectSettings.customOptionLabel') },
  ];

  const getLengthScopeSelectValue = () => {
    if (showCustomLengthScopeInput) return '_custom_length_scope_';
    if (config.lengthScope && safeStoryLengthScopes.includes(config.lengthScope as StoryLengthScope)) {
      return config.lengthScope;
    }
    if (config.lengthScope && !safeStoryLengthScopes.includes(config.lengthScope as StoryLengthScope) && typeof config.lengthScope === 'string' && config.lengthScope.trim() !== ''){
        return '_custom_length_scope_';
    }
    return safeStoryLengthScopes[0]; 
  };

  const handleLengthScopeSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_length_scope_') {
      setShowCustomLengthScopeInput(true);
      updateFieldState('lengthScope', customLengthScopeText);
    } else {
      setShowCustomLengthScopeInput(false);
      updateFieldState('lengthScope', selectedValue as StoryLengthScope);
    }
  }, [customLengthScopeText, updateFieldState]);

  const handleCustomLengthScopeInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomLengthScopeText(newCustomText);
    if (showCustomLengthScopeInput) {
      updateFieldState('lengthScope', newCustomText);
    }
  }, [showCustomLengthScopeInput, updateFieldState]);


  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="xl">
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-2">
        
        {!storyBeingModified && ( 
            <div className="my-4">
                <Button type="button" onClick={handlePrefill} leftIcon={<IconSparkles className="w-4 h-4" />} variant="secondary" isLoading={isLoadingAi}>
                    {t('storyConfigForm.prefillButton')}
                </Button>
            </div>
        )}
        {aiError && <p className="my-2 text-xs text-red-400 bg-red-900 bg-opacity-20 p-2 rounded">{aiError.startsWith('AI Error') ? aiError : t('app.error') + ": " + aiError}</p>}
        
        <div>
          <label htmlFor="lengthScopeSelect" className="block text-sm font-medium text-gray-300 mb-1">
            {t('storyConfigForm.lengthScopeLabel')}
          </label>
          <Select
            id="lengthScopeSelect"
            name="lengthScope"
            value={getLengthScopeSelectValue()}
            onChange={handleLengthScopeSelectChange}
            options={lengthScopeSelectOptions}
            placeholder={t('projectSettings.selectPlaceholder')}
            required
          />
          {showCustomLengthScopeInput && (
            <Input
              label={t('storyConfigForm.customLengthScopeLabel')}
              name="customLengthScopeText"
              value={customLengthScopeText}
              onChange={handleCustomLengthScopeInputChange}
              placeholder={t('storyConfigForm.customLengthScopePlaceholder')}
              className="mt-2"
            />
          )}
        </div>

        <FieldWithSuggest labelKey="storyConfigForm.titleLabel" fieldPath="title" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
            <Input name="title" value={config.title || ''} onChange={handleStdInputChange} placeholder={t('storyConfigForm.titlePlaceholder')} />
        </FieldWithSuggest>

        <div>
            <h3 className="text-lg font-semibold text-indigo-300 mb-2">{t('storyConfigForm.charactersLabel')}</h3>
            {characters.length === 0 && <p className="text-sm text-gray-400">{t('storyConfigForm.noCharactersMessage')}</p>}
            <div className="space-y-2 mb-2 max-h-28 overflow-y-auto">
                {storyCharacterIds.map(charId => { 
                    const char = characters.find(c => c.id === charId);
                    return (
                        <div key={charId} className="flex items-center justify-between p-1.5 bg-gray-700 rounded text-sm">
                            <span>{char?.name || t('characterForm.unknownCharacter')}</span>
                            <Button type="button" onClick={() => handleRemoveCharacterFromStory(charId)} variant="danger" size="sm" className="px-2 py-0.5">X</Button>
                        </div>
                    );
                })}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <SuggestableInput
                    label={t('storyConfigForm.selectCharacterLabel')}
                    name="tempCharacterName"
                    value={tempCharacterName}
                    onChange={setTempCharacterName}
                    suggestionsSource={characterNameSuggestions.filter(name => !storyCharacterIds.includes(characters.find(c=>c.name===name)?.id || ''))}
                    placeholder={t('storyConfigForm.selectCharacterPlaceholder')}
                />
                 <Button type="button" onClick={handleAddCharacterToStory} variant="secondary" className="h-10 mt-auto md:mt-7">{t('storyConfigForm.addCharacterToStoryButton')}</Button>
            </div>
        </div>
        
        <div>
            <h3 className="text-lg font-semibold text-indigo-300 mb-2">{t('storyConfigForm.locationsLabel')}</h3>
            {locations.length === 0 && <p className="text-sm text-gray-400">{t('storyConfigForm.noLocationsMessage')}</p>}
            <div className="space-y-2 mb-2 max-h-28 overflow-y-auto">
                {storyLocationIds.map(locId => {
                    const loc = locations.find(l => l.id === locId);
                    return (
                        <div key={locId} className="flex items-center justify-between p-1.5 bg-gray-700 rounded text-sm">
                            <span>{loc?.name}</span>
                            <Button type="button" onClick={() => handleRemoveLocationFromStory(locId)} variant="danger" size="sm" className="px-2 py-0.5">X</Button>
                        </div>
                    );
                })}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <SuggestableInput
                    label={t('storyConfigForm.selectLocationLabel')}
                    name="tempLocationName"
                    value={tempLocationName}
                    onChange={setTempLocationName}
                    suggestionsSource={locationNameSuggestions.filter(name => !storyLocationIds.includes(locations.find(l=>l.name === name)?.id || ''))}
                    placeholder={t('storyConfigForm.selectLocationPlaceholder')}
                />
                 <Button type="button" onClick={handleAddLocationToStory} variant="secondary" className="h-10 mt-auto md:mt-7">{t('storyConfigForm.addLocationToStoryButton')}</Button>
            </div>
        </div>

        <FieldWithSuggest labelKey="storyConfigForm.plotArchetypeLabel" fieldPath="plotArchetype" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
            <Input name="plotArchetype" value={config.plotArchetype || ''} onChange={handleStdInputChange} placeholder={t('storyConfigForm.plotArchetypePlaceholder')} />
        </FieldWithSuggest>

        <FieldWithSuggest labelKey="storyConfigForm.themesLabel" fieldPath="themes" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
            <Textarea name="themes" value={config.themes || ''} onChange={handleStdInputChange} placeholder={t('storyConfigForm.themesPlaceholder')} rows={2}/>
        </FieldWithSuggest>
        <FieldWithSuggest labelKey="storyConfigForm.settingSnippetLabel" fieldPath="settingSnippet" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
             <Textarea name="settingSnippet" value={config.settingSnippet || ''} onChange={handleStdInputChange} placeholder={t('storyConfigForm.settingSnippetPlaceholder')} rows={3} />
        </FieldWithSuggest>
        <FieldWithSuggest labelKey="storyConfigForm.conflictPromptsLabel" fieldPath="conflictPrompts" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
            <Textarea name="conflictPrompts" value={config.conflictPrompts || ''} onChange={handleStdInputChange} placeholder={t('storyConfigForm.conflictPromptsPlaceholder')} rows={3}/>
        </FieldWithSuggest>

        <div className="mt-6 flex justify-end space-x-3 pt-4 border-t border-gray-700 sticky bottom-0 bg-gray-800 pb-2 z-10">
          <Button type="button" onClick={onClose} variant="secondary" disabled={isLoadingAi}>{t('storyConfigForm.cancelButton')}</Button>
          <Button type="submit" variant="primary" isLoading={isLoadingAi} disabled={isLoadingAi || storyCharacterIds.length === 0}>
            {storyBeingModified ? t('storyConfigForm.saveButton') : t('storyConfigForm.generateButton')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default StoryConfigForm;
