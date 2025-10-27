
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ImageConfig, Character, StoryOutputItem, ArtStyle, ImageFormat, Location } from '../../types';
import Button from '../ui/Button';
import SuggestableInput from '../ui/SuggestableInput';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Modal from '../ui/Modal';
import AiSuggestButton from '../ui/AiSuggestButton';
import Select from '../ui/Select'; // Imported Select
import { ART_STYLES, IMAGE_FORMATS, IconSparkles } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface ImageConfigFormProps {
  isOpen: boolean;
  onClose: () => void;
  characters: Character[];
  stories: StoryOutputItem[];
  locations: Location[];
  onGenerate: (config: ImageConfig) => void;
  onSuggestField: (fieldPath: string, currentFormData: ImageConfig, fieldLabel: string) => Promise<string | null>;
  onPrefillForm: () => Promise<Partial<ImageConfig> | null>;
  isLoadingAi: boolean;
  aiError: string | null;
}

const initialConfig: ImageConfig = {
  storyContext: '',
  characterIds: [],
  locationId: undefined,
  artStyle: ArtStyle.Photorealistic, // Default art style
  mood: 'Cinematic',
  composition: 'Medium Shot',
  formatAspectRatio: ImageFormat.Landscape_16_9, // Default format
  negativePrompts: '',
  colorPalette: '',
  characterPose: '',
  characterExpression: '',
  characterAction: '',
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
FieldWithSuggest.displayName = 'FieldWithSuggestImage';


const ImageConfigForm: React.FC<ImageConfigFormProps> = ({ 
    isOpen, onClose, characters, stories, locations, onGenerate,
    onSuggestField, onPrefillForm, isLoadingAi, aiError 
}) => {
  const { t } = useTranslation();
  const [config, setConfig] = useState<ImageConfig>(initialConfig);
  const [selectedStoryDisplayText, setSelectedStoryDisplayText] = useState<string>(''); 
  const [tempCharacterName, setTempCharacterName] = useState('');
  const [selectedLocationName, setSelectedLocationName] = useState<string>('');
  const configRef = useRef(config);

  const [showCustomArtStyleInput, setShowCustomArtStyleInput] = useState(false);
  const [customArtStyleText, setCustomArtStyleText] = useState('');
  const [showCustomFormatInput, setShowCustomFormatInput] = useState(false);
  const [customFormatText, setCustomFormatText] = useState('');


  useEffect(() => {
      configRef.current = config;
  }, [config]);

  useEffect(() => {
    if (isOpen) { 
        const newInitialConfig = JSON.parse(JSON.stringify(initialConfig));
        setConfig(newInitialConfig); 
        setSelectedStoryDisplayText('');
        setTempCharacterName('');
        setSelectedLocationName('');

        // Initialize custom state for Art Style
        const initialArtStyle = newInitialConfig.artStyle;
        const isArtStyleCustom = typeof initialArtStyle === 'string' && initialArtStyle.trim() !== '' && !Object.values(ArtStyle).includes(initialArtStyle as ArtStyle);
        setShowCustomArtStyleInput(isArtStyleCustom);
        setCustomArtStyleText(isArtStyleCustom ? initialArtStyle : '');
        
        // Initialize custom state for Format
        const initialFormat = newInitialConfig.formatAspectRatio;
        const isFormatCustom = typeof initialFormat === 'string' && initialFormat.trim() !== '' && !Object.values(ImageFormat).includes(initialFormat as ImageFormat);
        setShowCustomFormatInput(isFormatCustom);
        setCustomFormatText(isFormatCustom ? initialFormat : '');
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedStoryDisplayText) {
        // Story ID is now embedded in the latter part for uniqueness if titles are similar
        const storyIdMatch = selectedStoryDisplayText.match(/\[ID:(story-.*?)\]$/);
        if (storyIdMatch && storyIdMatch[1]) {
            const story = stories.find(s => s.id === storyIdMatch[1]);
            if (story && story.variations && story.variations.length > 0) {
                const mainVariationIndex = 
                    typeof story.selectedVariationIndex === 'number' &&
                    story.selectedVariationIndex >= 0 &&
                    story.selectedVariationIndex < story.variations.length
                    ? story.selectedVariationIndex
                    : 0;
                setConfig(prev => ({...prev, storyContext: story.variations[mainVariationIndex]}));
            }
        }
    }
  }, [selectedStoryDisplayText, stories]);
  
  useEffect(() => { 
    if (selectedLocationName) {
        const loc = locations.find(l => l.name === selectedLocationName);
        setConfig(prev => ({ ...prev, locationId: loc?.id }));
    } else {
        setConfig(prev => ({ ...prev, locationId: undefined }));
    }
  }, [selectedLocationName, locations]);


  const updateFieldState = useCallback((fieldPath: string, value: any) => {
    setConfig(prev => ({ ...prev, [fieldPath]: value }));
  }, []);
  
  const handleStdInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { // Added HTMLSelectElement
     const { name, value } = e.target;
     updateFieldState(name, value);
  }, [updateFieldState]);

  const handleAddCharacterToImage = useCallback(() => {
    const charToAdd = characters.find(c => c.name === tempCharacterName);
    if (charToAdd && !config.characterIds?.includes(charToAdd.id)) {
      setConfig(prev => ({ ...prev, characterIds: [...(prev.characterIds || []), charToAdd.id] }));
      setTempCharacterName(''); 
    } else if (!charToAdd) {
        alert(t('characterForm.unknownCharacter'));
    }
  }, [characters, tempCharacterName, config.characterIds, t]);

  const handleRemoveCharacterFromImage = useCallback((charIdToRemove: string) => {
    setConfig(prev => ({ ...prev, characterIds: prev.characterIds?.filter(id => id !== charIdToRemove) }));
  }, []);


  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!configRef.current.storyContext.trim()) { 
        alert(t('imageConfigForm.storyContextRequiredError'));
        return;
    }
    // Ensure custom art style/format is correctly set if custom input is active
    let finalConfig = { ...configRef.current };
    if (showCustomArtStyleInput) {
        finalConfig.artStyle = customArtStyleText;
    }
    if (showCustomFormatInput) {
        finalConfig.formatAspectRatio = customFormatText;
    }
    onGenerate(finalConfig);
  }, [onGenerate, t, showCustomArtStyleInput, customArtStyleText, showCustomFormatInput, customFormatText]);

  const stableMakeSuggestion = useCallback(
    async (fieldPath: string, fieldLabelKey: string) => {
        const fieldLabel = t(fieldLabelKey);
        const suggestion = await onSuggestField(fieldPath, configRef.current, fieldLabel);
        if (suggestion !== null) {
            updateFieldState(fieldPath, suggestion);
        }
    },
    [onSuggestField, t, updateFieldState]
  );

  const handlePrefill = useCallback(async () => {
    const prefillData = await onPrefillForm();
    if (prefillData) {
        setConfig(prev => {
            let newConfig = {...prev, ...prefillData};
            newConfig.storyContext = prefillData.storyContext || prev.storyContext;
            newConfig.mood = prefillData.mood || prev.mood;
            newConfig.composition = prefillData.composition || prev.composition;
            newConfig.colorPalette = prefillData.colorPalette || prev.colorPalette;
            newConfig.negativePrompts = prefillData.negativePrompts || prev.negativePrompts;

            if (prefillData.artStyle) {
                const artStyleVal = prefillData.artStyle;
                const isCustom = typeof artStyleVal === 'string' && artStyleVal.trim() !== '' && !Object.values(ArtStyle).includes(artStyleVal as ArtStyle);
                newConfig.artStyle = artStyleVal;
                setShowCustomArtStyleInput(isCustom);
                setCustomArtStyleText(isCustom ? artStyleVal : '');
            } else { // Default if not prefilled
                newConfig.artStyle = ArtStyle.Photorealistic;
                setShowCustomArtStyleInput(false);
                setCustomArtStyleText('');
            }

            if (prefillData.formatAspectRatio) {
                const formatVal = prefillData.formatAspectRatio;
                const isCustom = typeof formatVal === 'string' && formatVal.trim() !== '' && !Object.values(ImageFormat).includes(formatVal as ImageFormat);
                newConfig.formatAspectRatio = formatVal;
                setShowCustomFormatInput(isCustom);
                setCustomFormatText(isCustom ? formatVal : '');
            } else { // Default if not prefilled
                 newConfig.formatAspectRatio = ImageFormat.Landscape_16_9;
                 setShowCustomFormatInput(false);
                 setCustomFormatText('');
            }
            return newConfig;
        });
        if (prefillData.storyContext) setSelectedStoryDisplayText('');
    }
  }, [onPrefillForm]);

  const storySuggestions = stories.map(story => {
      const mainVariationIndex = 
          typeof story.selectedVariationIndex === 'number' &&
          story.selectedVariationIndex >= 0 &&
          story.selectedVariationIndex < (story.variations?.length || 0)
          ? story.selectedVariationIndex
          : 0;
      // Embed ID at the end for uniqueness, less visible
      return `${story.title.substring(0,30)}... (${t('storyOutputDisplay.variationButton', {index: mainVariationIndex + 1})}) [ID:${story.id}]`;
    }
  );
  const characterNameSuggestions = characters.map(c => c.name);
  const locationNameSuggestions = locations.map(l => l.name); 
  
  const artStyleEnumKeys = Object.keys(ArtStyle) as Array<keyof typeof ArtStyle>;
  const artStyleSelectOptions = [
    ...artStyleEnumKeys.map(key => ({
      value: ArtStyle[key], 
      label: t(`enums.ArtStyle.${key}`), 
    })),
    { value: '_custom_art_style_', label: t('projectSettings.customOptionLabel') },
  ];

  const getArtStyleSelectValue = () => {
    if (showCustomArtStyleInput) return '_custom_art_style_';
    // ART_STYLES is Object.values(ArtStyle) which are the string values
    return config.artStyle && ART_STYLES.includes(config.artStyle as ArtStyle) ? config.artStyle : (ART_STYLES[0] || '');
  };
  
  const handleArtStyleSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_art_style_') {
      setShowCustomArtStyleInput(true);
      updateFieldState('artStyle', customArtStyleText);
    } else {
      setShowCustomArtStyleInput(false);
      updateFieldState('artStyle', selectedValue as ArtStyle);
    }
  }, [customArtStyleText, updateFieldState]);

  const handleCustomArtStyleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomArtStyleText(newCustomText);
    if (showCustomArtStyleInput) {
      updateFieldState('artStyle', newCustomText);
    }
  }, [showCustomArtStyleInput, updateFieldState]);

  const imageFormatEnumKeys = Object.keys(ImageFormat) as Array<keyof typeof ImageFormat>;
  const formatSelectOptions = [
    ...imageFormatEnumKeys.map(key => ({
      value: ImageFormat[key],
      label: t(`enums.ImageFormat.${key}`),
    })),
    { value: '_custom_format_', label: t('projectSettings.customOptionLabel') },
  ];

  const getFormatSelectValue = () => {
    if (showCustomFormatInput) return '_custom_format_';
    // IMAGE_FORMATS is Object.values(ImageFormat)
    return config.formatAspectRatio && IMAGE_FORMATS.includes(config.formatAspectRatio as ImageFormat) ? config.formatAspectRatio : (IMAGE_FORMATS[0] || '');
  };

  const handleFormatSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_format_') {
      setShowCustomFormatInput(true);
      updateFieldState('formatAspectRatio', customFormatText);
    } else {
      setShowCustomFormatInput(false);
      updateFieldState('formatAspectRatio', selectedValue as ImageFormat);
    }
  }, [customFormatText, updateFieldState]);

  const handleCustomFormatInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomFormatText(newCustomText);
    if (showCustomFormatInput) {
      updateFieldState('formatAspectRatio', newCustomText);
    }
  }, [showCustomFormatInput, updateFieldState]);


  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('imageConfigForm.title')} size="xl">
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-2">
        
        <div className="my-4">
            <Button type="button" onClick={handlePrefill} leftIcon={<IconSparkles className="w-4 h-4" />} variant="secondary" isLoading={isLoadingAi}>
                {t('imageConfigForm.prefillButton')}
            </Button>
        </div>
        {aiError && <p className="my-2 text-xs text-red-400 bg-red-900 bg-opacity-20 p-2 rounded">{aiError.startsWith('AI Error') ? aiError : t('app.error') + ": " + aiError}</p>}
        
        <SuggestableInput 
            label={t('imageConfigForm.selectStoryLabel')}
            name="selectedStory"
            value={selectedStoryDisplayText}
            onChange={setSelectedStoryDisplayText}
            suggestionsSource={storySuggestions}
            placeholder={t('imageConfigForm.selectStoryPlaceholder')}
        />
        <FieldWithSuggest labelKey="imageConfigForm.storyContextLabel" fieldPath="storyContext" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
            <Textarea 
                name="storyContext" 
                value={config.storyContext} 
                onChange={handleStdInputChange} 
                rows={4}
                placeholder={t('imageConfigForm.storyContextPlaceholder')} 
                required 
            />
        </FieldWithSuggest>

        <SuggestableInput
            label={t('imageConfigForm.primaryLocationLabel')}
            name="selectedLocationName"
            value={selectedLocationName}
            onChange={setSelectedLocationName}
            suggestionsSource={locationNameSuggestions}
            placeholder={t('imageConfigForm.selectLocationPlaceholder')}
        />

        <div>
            <h3 className="text-lg font-semibold text-indigo-300 mb-2">{t('imageConfigForm.charactersLabelSimple')}</h3>
             <div className="flex items-end gap-2 mb-2">
                <SuggestableInput
                    name="tempCharacterName"
                    label="" 
                    value={tempCharacterName}
                    onChange={setTempCharacterName}
                    suggestionsSource={characterNameSuggestions.filter(name => !config.characterIds?.includes(characters.find(c=>c.name===name)?.id || ''))}
                    placeholder={t('storyConfigForm.selectCharacterPlaceholder')}
                    className="flex-grow"
                />
                <Button type="button" onClick={handleAddCharacterToImage} variant="secondary" className="h-10">{t('imageConfigForm.addCharacterButton')}</Button>
            </div>
            <div className="flex flex-wrap gap-2">
                {config.characterIds?.map(charId => {
                    const char = characters.find(c => c.id === charId);
                    return char ? (
                        <span key={charId} className="px-2 py-1 bg-indigo-600 text-white text-xs rounded-full flex items-center">
                            {char.name}
                            <button type="button" onClick={() => handleRemoveCharacterFromImage(charId)} className="ml-1.5 text-indigo-200 hover:text-white text-xs">X</button>
                        </span>
                    ) : null;
                })}
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldWithSuggest labelKey="imageConfigForm.poseLabel" fieldPath="characterPose" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
                <Input name="characterPose" value={config.characterPose || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.posePlaceholder')} />
            </FieldWithSuggest>
            <FieldWithSuggest labelKey="imageConfigForm.expressionLabel" fieldPath="characterExpression" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
                <Input name="characterExpression" value={config.characterExpression || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.expressionPlaceholder')} />
            </FieldWithSuggest>
            <FieldWithSuggest labelKey="imageConfigForm.actionLabel" fieldPath="characterAction" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
                <Input name="characterAction" value={config.characterAction || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.actionPlaceholder')} />
            </FieldWithSuggest>
            
            <div>
              <label htmlFor="artStyleSelect" className="block text-sm font-medium text-gray-300 mb-1">
                {t('imageConfigForm.artStyleLabel')}
              </label>
              <Select
                id="artStyleSelect"
                name="artStyleSelect" 
                value={getArtStyleSelectValue()}
                onChange={handleArtStyleSelectChange}
                options={artStyleSelectOptions}
                placeholder={t('projectSettings.selectPlaceholder')}
              />
              {showCustomArtStyleInput && (
                <Input
                  label={t('imageConfigForm.customArtStyleLabel')}
                  name="customArtStyleText"
                  value={customArtStyleText}
                  onChange={handleCustomArtStyleInputChange}
                  placeholder={t('imageConfigForm.customArtStylePlaceholder')}
                  className="mt-2"
                />
              )}
            </div>
            
            <FieldWithSuggest labelKey="imageConfigForm.moodLabel" fieldPath="mood" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
                 <Input name="mood" value={config.mood || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.moodPlaceholder')} />
            </FieldWithSuggest>
            <FieldWithSuggest labelKey="imageConfigForm.compositionLabel" fieldPath="composition" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
                <Input name="composition" value={config.composition || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.compositionPlaceholder')} />
            </FieldWithSuggest>
            
            <div>
              <label htmlFor="formatSelect" className="block text-sm font-medium text-gray-300 mb-1">
                {t('imageConfigForm.formatAspectRatioLabel')}
              </label>
              <Select
                id="formatSelect"
                name="formatSelect" 
                value={getFormatSelectValue()}
                onChange={handleFormatSelectChange}
                options={formatSelectOptions}
                placeholder={t('projectSettings.selectPlaceholder')}
              />
              {showCustomFormatInput && (
                <Input
                  label={t('imageConfigForm.customFormatLabel')}
                  name="customFormatText"
                  value={customFormatText}
                  onChange={handleCustomFormatInputChange}
                  placeholder={t('imageConfigForm.customFormatPlaceholder')}
                  className="mt-2"
                />
              )}
            </div>

            <FieldWithSuggest labelKey="imageConfigForm.dominantColorsLabel" fieldPath="colorPalette" className="md:col-span-2" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
                 <Input name="colorPalette" value={config.colorPalette || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.dominantColorsPlaceholder')} />
            </FieldWithSuggest>
        </div>
        
        <FieldWithSuggest labelKey="imageConfigForm.negativePromptsLabel" fieldPath="negativePrompts" onMakeSuggestion={stableMakeSuggestion} isLoadingAi={isLoadingAi}>
            <Textarea name="negativePrompts" value={config.negativePrompts || ''} onChange={handleStdInputChange} placeholder={t('imageConfigForm.negativePromptsPlaceholder')} rows={2}/>
        </FieldWithSuggest>

        <div className="mt-6 flex justify-end space-x-3 pt-4 border-t border-gray-700 sticky bottom-0 bg-gray-800 pb-2 z-10">
          <Button type="button" onClick={onClose} variant="secondary" disabled={isLoadingAi}>{t('imageConfigForm.cancelButton')}</Button>
          <Button type="submit" variant="primary" isLoading={isLoadingAi} disabled={isLoadingAi || !config.storyContext.trim()}>
            {t('imageConfigForm.generateButton')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ImageConfigForm;
