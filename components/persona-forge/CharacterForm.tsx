
import React, { useState, useEffect, useContext, useCallback, useRef }  from 'react';
import { Character, CharacterRelationship, CharacterCategory, initialCharacterState } from '../../types';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Select from '../ui/Select';
import SuggestableInput from '../ui/SuggestableInput';
import Modal from '../ui/Modal';
import AiSuggestButton from '../ui/AiSuggestButton';
import Tooltip from '../ui/Tooltip';
import { ProjectContext } from '../../contexts/ProjectContext';
import { CHARACTER_CATEGORIES, IconSparkles, IconQuestionMarkCircle, MYERS_BRIGGS_TYPES } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface CharacterFormProps {
  isOpen: boolean;
  onClose: () => void;
  character: Character | null;
  onSave: (character: Character) => void;
  projectCharacters: Character[];
  onSuggestField: (fieldPath: string, currentFormData: Character, fieldLabel: string) => Promise<string | null>;
  onPrefillForm: () => Promise<Partial<Character> | null>;
  isLoadingAi: boolean;
  aiError: string | null;
  isNewCharacterInstance: boolean;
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
  labelKey,
  fieldPath,
  children,
  className,
  onMakeSuggestion,
  isLoadingAi,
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
FieldWithSuggest.displayName = 'FieldWithSuggest';


const CharacterForm: React.FC<CharacterFormProps> = ({
    isOpen, onClose, character, onSave, projectCharacters,
    onSuggestField, onPrefillForm, isLoadingAi, aiError, isNewCharacterInstance
}) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<Character>(
    character || { ...initialCharacterState, id: `char-new-${Date.now()}`, visualReferenceUrl: '', moodBoardUrls: [] }
  );

  const [currentRelationshipText, setCurrentRelationshipText] = useState({ characterName: '', type: '', description: '' });
  const { setError: setGlobalError } = useContext(ProjectContext);
  const formDataRef = useRef(formData);

  const [showCustomCategoryInput, setShowCustomCategoryInput] = useState(false);
  const [customCategoryText, setCustomCategoryText] = useState('');

  const predefinedCategoryEnums = CHARACTER_CATEGORIES.filter(c => c !== CharacterCategory.Custom);

  const prevIsOpenRef = useRef(isOpen);
  const prevCharacterIdRef = useRef(character?.id);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);


  useEffect(() => {
    const currentCharacterId = character?.id;
    // Initialize or reset the form if:
    // 1. The modal is opened (isOpen becomes true from false).
    // 2. The character being edited changes (character.id is different from the previous character.id).
    if (isOpen && (!prevIsOpenRef.current || (prevCharacterIdRef.current !== currentCharacterId))) {
        const sourceCharacter = character || { ...initialCharacterState, id: `char-new-${Date.now()}-${Math.random().toString(36).substring(2,7)}`, visualReferenceUrl: '', moodBoardUrls: [] };
        setFormData(JSON.parse(JSON.stringify(sourceCharacter)));

        const loadedCategory = sourceCharacter.category;
        const isCategoryCustom = typeof loadedCategory === 'string' &&
                                 loadedCategory.trim() !== '' &&
                                 !predefinedCategoryEnums.includes(loadedCategory as CharacterCategory);

        setShowCustomCategoryInput(isCategoryCustom);
        setCustomCategoryText(isCategoryCustom ? (loadedCategory || '') : '');
    }
    prevIsOpenRef.current = isOpen;
    prevCharacterIdRef.current = currentCharacterId;
  }, [isOpen, character, predefinedCategoryEnums]);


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

  const handleInputChange = useCallback((name: string, value: string) => {
    if (name === 'age' || name === 'apparentAge') {
        updateFieldState(name, value === '' ? undefined : Number(value));
    } else {
        updateFieldState(name, value);
    }
  }, [updateFieldState]);

  const handleStdInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
     const { name, value } = e.target;
     if (e.target.type === 'number') {
        updateFieldState(name, value === '' ? undefined : Number(value));
    } else {
        updateFieldState(name, value);
    }
  }, [updateFieldState]);


  const handleTagChange = useCallback((fieldPath: string, value: string) => {
     updateFieldState(fieldPath, value.split(',').map(tag => tag.trim()).filter(tag => tag));
  }, [updateFieldState]);

  const handleAddRelationship = useCallback(() => {
    const relatedChar = projectCharacters.find(c => c.name === currentRelationshipText.characterName);
    if (relatedChar && currentRelationshipText.type) {
        const newRelationship: CharacterRelationship = {
            characterId: relatedChar.id,
            type: currentRelationshipText.type,
            description: currentRelationshipText.description || ''
        };
        setFormData(prev => ({
            ...prev,
            backstory: {
                ...(prev.backstory || {}),
                relationships: [...(prev.backstory?.relationships || []), newRelationship]
            }
        }));
        setCurrentRelationshipText({ characterName: '', type: '', description: '' });
    } else if (!relatedChar) {
        setGlobalError(t('characterForm.relationshipCharacterLabel') + ": " + t('characterForm.unknownCharacter'));
    }
  }, [projectCharacters, currentRelationshipText, setGlobalError, t]);

  const handleRemoveRelationship = useCallback((index: number) => {
    setFormData(prev => ({
        ...prev,
        backstory: {
            ...(prev.backstory || {}),
            relationships: prev.backstory?.relationships?.filter((_, i) => i !== index) || []
        }
    }));
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!formDataRef.current.name.trim()) {
        setGlobalError(t('characterForm.nameRequiredError'));
        return;
    }
    let finalFormData = {...formDataRef.current};
    if (showCustomCategoryInput && customCategoryText.trim()) {
        finalFormData.category = customCategoryText.trim();
    } else if (showCustomCategoryInput && !customCategoryText.trim()) {
        finalFormData.category = CharacterCategory.Custom;
    }
    onSave(finalFormData);
    setGlobalError(null);
  }, [onSave, setGlobalError, t, showCustomCategoryInput, customCategoryText]);

  const handleCategorySelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === CharacterCategory.Custom) {
      setShowCustomCategoryInput(true);
      // When "Custom..." is selected, formData.category should reflect the current custom text,
      // or be empty if the user intends to type a new one.
      // The customCategoryText is the source of truth for the input field.
      updateFieldState('category', customCategoryText.trim() || '');
    } else {
      setShowCustomCategoryInput(false);
      setCustomCategoryText(''); 
      updateFieldState('category', selectedValue as CharacterCategory);
    }
  }, [customCategoryText, updateFieldState]);

  const handleCustomCategoryInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomCategoryText(newCustomText);
    // If custom input is active, formData.category should reflect its content.
    if (showCustomCategoryInput) {
      updateFieldState('category', newCustomText.trim());
    }
  }, [showCustomCategoryInput, updateFieldState]);

  const stableMakeSuggestion = useCallback(
    async (fieldPath: string, fieldLabelKey: string) => {
        const fieldLabel = t(fieldLabelKey);
        const suggestion = await onSuggestField(fieldPath, formDataRef.current, fieldLabel);
        if (suggestion !== null) {
            if (fieldPath === "personality.coreTraits" || fieldPath === "backstory.skills" || fieldPath === "backstory.abilities") {
                handleTagChange(fieldPath, suggestion);
            } else if (fieldPath === "category") {
                const knownCategory = predefinedCategoryEnums.find(
                    catVal => t(`enums.CharacterCategory.${catVal}`) === suggestion || catVal === suggestion
                );
                if (knownCategory) {
                    updateFieldState('category', knownCategory as CharacterCategory);
                    setShowCustomCategoryInput(false);
                    setCustomCategoryText('');
                } else {
                    setCustomCategoryText(suggestion);
                    updateFieldState('category', suggestion);
                    setShowCustomCategoryInput(true);
                }
            }
            else {
                updateFieldState(fieldPath, suggestion);
            }
        }
    },
    [onSuggestField, t, handleTagChange, updateFieldState, predefinedCategoryEnums]
  );

 const handleInternalPrefill = useCallback(async () => {
      const prefillData = await onPrefillForm();
      if (prefillData) {
          setFormData(prev => {
              let newForm = { ...prev };
              newForm = {
                ...newForm,
                ...prefillData,
                physicalAppearance: { ...(newForm.physicalAppearance || initialCharacterState.physicalAppearance), ...(prefillData.physicalAppearance || {}) },
                personality: { ...(newForm.personality || initialCharacterState.personality), ...(prefillData.personality || {}) },
                backstory: { ...(newForm.backstory || initialCharacterState.backstory), ...(prefillData.backstory || {}) },
                voice: { ...(newForm.voice || initialCharacterState.voice), ...(prefillData.voice || {}) },
              };

              if (prefillData.category) {
                const loadedCategory = prefillData.category;
                const isCategoryCustom = typeof loadedCategory === 'string' &&
                                         loadedCategory.trim() !== '' &&
                                         !predefinedCategoryEnums.includes(loadedCategory as CharacterCategory);
                newForm.category = loadedCategory;
                setShowCustomCategoryInput(isCategoryCustom);
                setCustomCategoryText(isCategoryCustom ? (loadedCategory || '') : '');
              } else {
                  newForm.category = prev.category || initialCharacterState.category;
                  const isDefaultCustom = typeof newForm.category === 'string' && !predefinedCategoryEnums.includes(newForm.category as CharacterCategory);
                  setShowCustomCategoryInput(isDefaultCustom);
                  setCustomCategoryText(isDefaultCustom ? (newForm.category || '') : '');
              }


              if (prefillData.personality?.coreTraits) {
                  newForm.personality.coreTraits = Array.isArray(prefillData.personality.coreTraits)
                                                  ? prefillData.personality.coreTraits
                                                  : String(prefillData.personality.coreTraits).split(',').map(tr => tr.trim()).filter(tr => tr);
              } else {
                  newForm.personality.coreTraits = newForm.personality?.coreTraits || [];
              }
              if (prefillData.backstory?.skills) {
                  newForm.backstory.skills = Array.isArray(prefillData.backstory.skills)
                                              ? prefillData.backstory.skills
                                              : String(prefillData.backstory.skills).split(',').map(s => s.trim()).filter(s => s);
              }
               if (prefillData.backstory?.abilities) {
                  newForm.backstory.abilities = Array.isArray(prefillData.backstory.abilities)
                                              ? prefillData.backstory.abilities
                                              : String(prefillData.backstory.abilities).split(',').map(s => s.trim()).filter(s => s);
              }
              return newForm;
          });
      }
  }, [onPrefillForm, predefinedCategoryEnums]);

  const renderSection = useCallback((titleKey: string, children: React.ReactNode) => (
    <div className="mb-6 p-4 bg-gray-750 rounded-md border border-gray-700">
        <h3 className="text-lg font-semibold text-indigo-300 mb-3">{t(titleKey)}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
            {children}
        </div>
    </div>
  ), [t]);

  const categorySelectOptions = [
    ...predefinedCategoryEnums.map(c => ({ value: c, label: t(`enums.CharacterCategory.${c}`) })),
    { value: CharacterCategory.Custom, label: t('enums.CharacterCategory.Custom') },
  ];

  // Simplified function to determine the value for the Select component
  const getCategorySelectValue = () => {
    if (showCustomCategoryInput) {
      // If custom input is shown, "Custom..." option should be selected in the dropdown
      return CharacterCategory.Custom;
    }
    // Otherwise, the dropdown should reflect the actual category value stored in formData,
    // or empty string if none (to allow placeholder to show).
    return formData.category || '';
  };


  const characterNameSuggestions = projectCharacters.filter(pc => pc.id !== formData.id).map(pc => pc.name);

  const showInternalPrefillButton = isNewCharacterInstance && !character;


  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isNewCharacterInstance ? t('characterForm.createTitle') : t('characterForm.editTitle')} size="xl">
      <form onSubmit={handleSubmit} className="space-y-1 max-h-[75vh] overflow-y-auto pr-3">
        {showInternalPrefillButton && (
            <div className="my-4">
                <Button type="button" onClick={handleInternalPrefill} leftIcon={<IconSparkles className="w-4 h-4" />} variant="secondary" isLoading={isLoadingAi}>
                    {t('characterForm.prefillButton')}
                </Button>
            </div>
        )}
        {aiError && <p className="my-2 text-xs text-red-400 bg-red-900 bg-opacity-20 p-2 rounded">{aiError.startsWith('AI Error') ? aiError : t('app.error') + ": " + aiError}</p>}

        {renderSection("Foundation", <>
            <FieldWithSuggest labelKey="characterForm.nameLabel" fieldPath="name" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="name" value={formData.name} onChange={handleStdInputChange} required placeholder={t('characterForm.nameLabel').replace('*','')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.aliasesLabel" fieldPath="aliases" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="aliases" value={formData.aliases || ''} onChange={handleStdInputChange} placeholder={t('characterForm.aliasesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.ageLabel" fieldPath="age" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="age" type="number" value={formData.age || ''} onChange={handleStdInputChange} placeholder={t('characterForm.ageLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.apparentAgeLabel" fieldPath="apparentAge" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="apparentAge" type="number" value={formData.apparentAge || ''} onChange={handleStdInputChange} placeholder={t('characterForm.apparentAgeLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.genderLabel" fieldPath="gender" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="gender" value={formData.gender || ''} onChange={handleStdInputChange} placeholder={t('characterForm.genderLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.pronounsLabel" fieldPath="pronouns" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="pronouns" value={formData.pronouns || ''} onChange={handleStdInputChange} placeholder={t('characterForm.pronounsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.speciesLabel" fieldPath="species" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="species" value={formData.species || ''} onChange={handleStdInputChange} placeholder={t('characterForm.speciesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.occupationLabel" fieldPath="occupation" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="occupation" value={formData.occupation || ''} onChange={handleStdInputChange} placeholder={t('characterForm.occupationLabel')} /></FieldWithSuggest>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label htmlFor="categorySelect" className="block text-sm font-medium text-gray-300">
                  {t('characterForm.categoryLabel')}
                </label>
                <AiSuggestButton
                  onClick={() => stableMakeSuggestion('category', 'characterForm.categoryLabel')}
                  isProcessing={isLoadingAi}
                  title={t('aiSuggestButton.title', { label: t('characterForm.categoryLabel') })}
                />
              </div>
              <Select
                id="categorySelect"
                name="category"
                value={getCategorySelectValue()}
                onChange={handleCategorySelectChange}
                options={categorySelectOptions}
                placeholder={t('projectSettings.selectPlaceholder')}
              />
              {showCustomCategoryInput && (
                <Input
                  label={t('characterForm.customCategoryLabel')}
                  name="customCategoryText"
                  value={customCategoryText}
                  onChange={handleCustomCategoryInputChange}
                  placeholder={t('characterForm.customCategoryPlaceholder')}
                  className="mt-2"
                />
              )}
            </div>
        </>)}

        {renderSection("characterForm.physicalAppearanceTitle", <>
            <FieldWithSuggest labelKey="characterForm.hairLabel" fieldPath="physicalAppearance.hair" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="physicalAppearance.hair" value={formData.physicalAppearance?.hair || ''} onChange={handleStdInputChange} placeholder={t('characterForm.hairLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.eyesLabel" fieldPath="physicalAppearance.eyes" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="physicalAppearance.eyes" value={formData.physicalAppearance?.eyes || ''} onChange={handleStdInputChange} placeholder={t('characterForm.eyesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.buildLabel" fieldPath="physicalAppearance.build" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="physicalAppearance.build" value={formData.physicalAppearance?.build || ''} onChange={handleStdInputChange} placeholder={t('characterForm.buildLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.heightLabel" fieldPath="physicalAppearance.height" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="physicalAppearance.height" value={formData.physicalAppearance?.height || ''} onChange={handleStdInputChange} placeholder={t('characterForm.heightLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.distinguishingFeaturesLabel" fieldPath="physicalAppearance.distinguishingFeatures" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="physicalAppearance.distinguishingFeatures" value={formData.physicalAppearance?.distinguishingFeatures || ''} onChange={handleStdInputChange} placeholder={t('characterForm.distinguishingFeaturesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.clothingStyleLabel" fieldPath="physicalAppearance.clothingStyle" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="physicalAppearance.clothingStyle" value={formData.physicalAppearance?.clothingStyle || ''} onChange={handleStdInputChange} placeholder={t('characterForm.clothingStyleLabel')} /></FieldWithSuggest>
        </>)}

        {renderSection("characterForm.personalityTitle", <>
            <FieldWithSuggest labelKey="characterForm.coreTraitsLabel" fieldPath="personality.coreTraits" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="personality.coreTraits" value={formData.personality?.coreTraits?.join(', ') || ''} onChange={(e) => handleTagChange('personality.coreTraits', e.target.value)} placeholder={t('characterForm.coreTraitsPlaceholder')} /></FieldWithSuggest>

            <div>
              <div className="flex items-center mb-1">
                <label htmlFor="personality.myersBriggs" className="block text-sm font-medium text-gray-300 mr-1">
                  {t('characterForm.myersBriggsLabel')}
                </label>
                <Tooltip text={t('characterForm.myersBriggsHelpText')} position="top">
                  <IconQuestionMarkCircle className="w-4 h-4 text-gray-400 hover:text-gray-200 cursor-help" />
                </Tooltip>
              </div>
              <Select
                name="personality.myersBriggs"
                value={formData.personality?.myersBriggs || ''}
                onChange={handleStdInputChange}
                options={MYERS_BRIGGS_TYPES.map(type => ({ value: type, label: type }))}
                placeholder={t('characterForm.myersBriggsPlaceholder')}
              />
            </div>

            <div>
              <div className="flex items-center mb-1">
                <label htmlFor="personality.enneagram" className="block text-sm font-medium text-gray-300 mr-1">
                  {t('characterForm.enneagramLabel')}
                </label>
                <Tooltip text={t('characterForm.enneagramHelpText')} position="top">
                  <IconQuestionMarkCircle className="w-4 h-4 text-gray-400 hover:text-gray-200 cursor-help" />
                </Tooltip>
                <div className="ml-auto">
                  <AiSuggestButton
                    onClick={() => stableMakeSuggestion('personality.enneagram', 'characterForm.enneagramLabel')}
                    isProcessing={isLoadingAi}
                    title={t('aiSuggestButton.title', { label: t('characterForm.enneagramLabel').replace('*','') })}
                  />
                </div>
              </div>
              <Input
                name="personality.enneagram"
                value={formData.personality?.enneagram || ''}
                onChange={handleStdInputChange}
                placeholder={t('characterForm.enneagramPlaceholder')}
              />
            </div>

            <FieldWithSuggest labelKey="characterForm.motivationsLabel" fieldPath="personality.motivations" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.motivations" value={formData.personality?.motivations || ''} onChange={handleStdInputChange} placeholder={t('characterForm.motivationsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.goalsLabel" fieldPath="personality.goals" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.goals" value={formData.personality?.goals || ''} onChange={handleStdInputChange} placeholder={t('characterForm.goalsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.fearsLabel" fieldPath="personality.fears" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.fears" value={formData.personality?.fears || ''} onChange={handleStdInputChange} placeholder={t('characterForm.fearsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.flawsLabel" fieldPath="personality.flaws" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.flaws" value={formData.personality?.flaws || ''} onChange={handleStdInputChange} placeholder={t('characterForm.flawsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.strengthsLabel" fieldPath="personality.strengths" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.strengths" value={formData.personality?.strengths || ''} onChange={handleStdInputChange} placeholder={t('characterForm.strengthsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.virtuesLabel" fieldPath="personality.virtues" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.virtues" value={formData.personality?.virtues || ''} onChange={handleStdInputChange} placeholder={t('characterForm.virtuesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.quirksLabel" fieldPath="personality.quirks" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="personality.quirks" value={formData.personality?.quirks || ''} onChange={handleStdInputChange} placeholder={t('characterForm.quirksLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.moralAlignmentLabel" fieldPath="personality.moralAlignment" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="personality.moralAlignment" value={formData.personality?.moralAlignment || ''} onChange={handleStdInputChange} placeholder={t('characterForm.moralAlignmentPlaceholder')}/></FieldWithSuggest>
        </>)}

        {renderSection("characterForm.backstoryTitle", <>
            <FieldWithSuggest labelKey="characterForm.keyLifeEventsLabel" fieldPath="backstory.keyLifeEvents" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="backstory.keyLifeEvents" value={formData.backstory?.keyLifeEvents || ''} onChange={handleStdInputChange} placeholder={t('characterForm.keyLifeEventsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.skillsLabel" fieldPath="backstory.skills" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="backstory.skills" value={formData.backstory?.skills?.join(', ') || ''} onChange={(e) => handleTagChange('backstory.skills', e.target.value)} placeholder={t('characterForm.skillsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.abilitiesLabel" fieldPath="backstory.abilities" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Input name="backstory.abilities" value={formData.backstory?.abilities?.join(', ') || ''} onChange={(e) => handleTagChange('backstory.abilities', e.target.value)} placeholder={t('characterForm.abilitiesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.beliefsLabel" fieldPath="backstory.beliefs" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="backstory.beliefs" value={formData.backstory?.beliefs || ''} onChange={handleStdInputChange} placeholder={t('characterForm.beliefsLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.valuesLabel" fieldPath="backstory.values" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="backstory.values" value={formData.backstory?.values || ''} onChange={handleStdInputChange} placeholder={t('characterForm.valuesLabel')} /></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.secretsLabel" fieldPath="backstory.secrets" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="backstory.secrets" value={formData.backstory?.secrets || ''} onChange={handleStdInputChange} placeholder={t('characterForm.secretsLabel')} /></FieldWithSuggest>
        </>)}

        <div className="mb-6 p-4 bg-gray-750 rounded-md border border-gray-700">
            <h3 className="text-lg font-semibold text-indigo-300 mb-3">{t('characterForm.relationshipsTitle')}</h3>
            <div className="space-y-2 mb-3">
            {formData.backstory?.relationships?.map((rel, index) => (
                <div key={`${rel.characterId}-${index}`} className="flex items-center justify-between p-2 bg-gray-700 rounded">
                    <span>{projectCharacters.find(c=>c.id === rel.characterId)?.name || t('characterForm.unknownCharacter')} - {rel.type}</span>
                    <Button type="button" onClick={() => handleRemoveRelationship(index)} variant="danger" size="sm">{t('characterForm.removeRelationshipButton')}</Button>
                </div>
            ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
                 <SuggestableInput
                    label={t('characterForm.relationshipCharacterLabel')}
                    name="relationshipCharacterName"
                    value={currentRelationshipText.characterName}
                    onChange={(value) => setCurrentRelationshipText(prev => ({ ...prev, characterName: value }))}
                    suggestionsSource={characterNameSuggestions}
                    placeholder={t('characterForm.relationshipCharacterPlaceholder')}
                />
                <Input
                    label={t('characterForm.relationshipTypeLabel')}
                    value={currentRelationshipText.type}
                    onChange={(e) => setCurrentRelationshipText(prev => ({ ...prev, type: e.target.value }))}
                    placeholder={t('characterForm.relationshipTypePlaceholder')}
                />
                <Button type="button" onClick={handleAddRelationship} variant="secondary" className="h-10 mt-auto">{t('characterForm.addRelationshipButton')}</Button>
            </div>
             <Textarea
                label={t('characterForm.relationshipDescriptionLabel')}
                value={currentRelationshipText.description || ''}
                onChange={(e) => setCurrentRelationshipText(prev => ({ ...prev, description: e.target.value }))}
                className="mt-2"
                placeholder={t('characterForm.relationshipDescriptionLabel')}
            />
        </div>

        {renderSection("characterForm.voiceTitle", <>
            <FieldWithSuggest labelKey="characterForm.speechPatternsLabel" fieldPath="voice.speechPatterns" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="voice.speechPatterns" value={formData.voice?.speechPatterns || ''} onChange={handleStdInputChange} placeholder={t('characterForm.speechPatternsPlaceholder')}/></FieldWithSuggest>
            <FieldWithSuggest labelKey="characterForm.commonPhrasesLabel" fieldPath="voice.commonPhrases" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}><Textarea name="voice.commonPhrases" value={formData.voice?.commonPhrases || ''} onChange={handleStdInputChange} placeholder={t('characterForm.commonPhrasesLabel')} /></FieldWithSuggest>
        </>)}

        <div className="mt-6 flex justify-end space-x-3 pt-4 border-t border-gray-700 sticky bottom-0 bg-gray-800 pb-4 z-10">
          <Button type="button" onClick={onClose} variant="secondary">{t('characterForm.cancelButton')}</Button>
          <Button type="submit" variant="primary" isLoading={isLoadingAi && !character}>{t('characterForm.saveButton')}</Button>
        </div>
      </form>
    </Modal>
  );
};

export default CharacterForm;
