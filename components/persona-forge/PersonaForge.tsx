
import React, { useState, useContext, useCallback, useRef } from 'react';
import { ProjectContext } from '../../contexts/ProjectContext';
import { Character, AiSuggestion, CharacterCategory, initialCharacterState, Language } from '../../types';
import CharacterForm from './CharacterForm';
import CharacterCard from './CharacterCard';
import RelationshipGraph from './RelationshipGraph'; 
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { IconPlus, IconSparkles, IconUserCircle, IconUsers, IconUpload, IconDownload, IconTrash } from '../../constants';
import { 
    suggestCharacterDetails, 
    checkCharacterConsistency, 
    analyzeCharacterArchetype, 
    generateCharacterVisual,
    getCharacterVisualPrompt, 
    suggestSingleCharacterField,
    prefillNewCharacterFormService, // Corrected import
    enrichCharacterFromText
} from '../../services/geminiService';
import { exportJsonToFile, importJsonFromFile } from '../../services/fileUtils';
import { useTranslation } from '../../hooks/useTranslation';
import EnrichCharacterModal from './EnrichCharacterModal'; // Corrected import path

type ActiveTab = 'cards' | 'relationships';

const PersonaForge: React.FC = () => {
  const { t } = useTranslation();
  const projectContext = useContext(ProjectContext);
  const { 
    currentProject, 
    addCharacterToCurrentProject, 
    updateCharacterInCurrentProject, 
    updateCharacterFromJson,
    deleteCharacterFromCurrentProject, 
    exportAllCharacters,
    importCharacters,
    setLoading, 
    setError: setGlobalError, 
    loading, 
    error: globalContextError 
  } = projectContext;
  
  const [selectedCharacterForEditing, setSelectedCharacterForEditing] = useState<Character | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isFormForNewCharacter, setIsFormForNewCharacter] = useState(false);
  const [prefilledDataForForm, setPrefilledDataForForm] = useState<Character | null>(null);

  const [isSuggestionsModalOpen, setIsSuggestionsModalOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<AiSuggestion[] | null>(null);
  const [suggestionType, setSuggestionType] = useState<string>('');
  const [activeTab, setActiveTab] = useState<ActiveTab>('cards');
  
  const [isDeleteConfirmModalOpen, setIsDeleteConfirmModalOpen] = useState(false);
  const [characterToDelete, setCharacterToDelete] = useState<Character | null>(null);
  const [visualGeneratingCharId, setVisualGeneratingCharId] = useState<string | null>(null);
  const [visualGenerationErrors, setVisualGenerationErrors] = useState<Record<string, string | null>>({});

  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [promptToDisplay, setPromptToDisplay] = useState('');
  const [promptModalCharacterName, setPromptModalCharacterName] = useState('');
  const [copySuccessMessage, setCopySuccessMessage] = useState('');

  // State for EnrichCharacterModal
  const [isEnrichModalOpen, setIsEnrichModalOpen] = useState(false);
  const [characterToEnrich, setCharacterToEnrich] = useState<Character | null>(null);

  const characterImportRef = useRef<HTMLInputElement>(null);

  const handleAddNewCharacter = () => {
    setSelectedCharacterForEditing(null);
    setPrefilledDataForForm(null);
    setIsFormForNewCharacter(true);
    setIsFormModalOpen(true);
  };

  const handleAddNewCharacterWithPrefill = async () => {
    if (!currentProject) return;
    setLoading(true);
    setGlobalError(null);
    setIsFormForNewCharacter(true);
    try {
        const aiData = await prefillNewCharacterFormService(currentProject.language);
        if (aiData) {
            const newId = `char-new-${Date.now()}-${Math.random().toString(36).substring(2,7)}`;
            const fullPrefilledData: Character = {
                ...initialCharacterState, 
                ...aiData,                
                id: newId,
                visualReferenceUrl: '',   
                moodBoardUrls: [],
            };
            fullPrefilledData.physicalAppearance = { ...initialCharacterState.physicalAppearance, ...(aiData.physicalAppearance || {}) };
            fullPrefilledData.personality = { ...initialCharacterState.personality, ...(aiData.personality || {}) };
            fullPrefilledData.backstory = { ...initialCharacterState.backstory, ...(aiData.backstory || {}) };
            if (!fullPrefilledData.personality.coreTraits) fullPrefilledData.personality.coreTraits = [];
            if (!fullPrefilledData.backstory.relationships) fullPrefilledData.backstory.relationships = [];
            if (!fullPrefilledData.backstory.skills) fullPrefilledData.backstory.skills = [];
            if (!fullPrefilledData.backstory.abilities) fullPrefilledData.backstory.abilities = [];

            setSelectedCharacterForEditing(null); 
            setPrefilledDataForForm(fullPrefilledData);
            setIsFormModalOpen(true);
        } else {
            setGlobalError(t('characterForm.aiCouldNotPrefill'));
            handleAddNewCharacter();
        }
    } catch (e: any) {
        setGlobalError(t('characterForm.errorPrefilling', { message: e.message }));
        handleAddNewCharacter(); 
    } finally {
        setLoading(false);
    }
  };


  const handleEditCharacter = (character: Character) => {
    setSelectedCharacterForEditing(character);
    setPrefilledDataForForm(null);
    setIsFormForNewCharacter(false);
    setIsFormModalOpen(true);
  };

  const requestDeleteCharacter = (character: Character) => {
    setCharacterToDelete(character);
    setIsDeleteConfirmModalOpen(true);
  };

  const cancelDeleteCharacterAction = () => {
    setIsDeleteConfirmModalOpen(false);
    setCharacterToDelete(null);
  };

  const confirmDeleteCharacterAction = async () => {
    if (!characterToDelete) return;

    if (typeof deleteCharacterFromCurrentProject === 'function') {
      try {
        await deleteCharacterFromCurrentProject(characterToDelete.id);
      } catch (error) {
        setGlobalError(t('app.error') + `: Failed to delete character. ${error instanceof Error ? error.message : String(error)}`);
      }
    } else {
      setGlobalError(t('app.error') + ": Character deletion service unavailable.");
    }
    cancelDeleteCharacterAction(); 
  };

  const handleSaveCharacter = async (characterData: Character) => {
    if (isFormForNewCharacter) {
        const { id, visualReferenceUrl, moodBoardUrls, ...newCharData } = characterData;
        await addCharacterToCurrentProject(newCharData as Omit<Character, 'id' | 'visualReferenceUrl' | 'moodBoardUrls'>);
    } else {
      await updateCharacterInCurrentProject(characterData);
    }
    setIsFormModalOpen(false);
    setSelectedCharacterForEditing(null);
    setPrefilledDataForForm(null);
  };
  
  const fetchAiSuggestions = useCallback(async (char: Character, type: 'traits' | 'backstory' | 'motivations' | 'flaws' | 'quirks' | 'consistency' | 'archetype' | 'visual') => {
    if (!currentProject) return;

    setLoading(true);
    if (type !== 'visual') {
      setGlobalError(null);
    } else {
      setVisualGenerationErrors(prev => ({ ...prev, [char.id]: null })); 
    }
    
    setSuggestionType(type);
    if (type === 'visual') {
        setVisualGeneratingCharId(char.id);
    }

    let result: AiSuggestion[] | string | null = null;
    const projectLang = currentProject.language;

    try {
      if (type === 'visual') {
        const visualResult = await generateCharacterVisual(char, projectLang);
        if (visualResult.imageUrl) {
          await updateCharacterInCurrentProject({ ...char, visualReferenceUrl: visualResult.imageUrl });
        } else if (visualResult.error) {
          let userMessage = '';
          if (visualResult.error.type === 'policy_child') {
            userMessage = t('personaForge.visualGenerationPolicyChildInfo', { apiMessage: visualResult.error.message });
          } else { 
            userMessage = t('personaForge.visualGenerationGenericError', { apiMessage: visualResult.error.message });
          }
          setVisualGenerationErrors(prev => ({ ...prev, [char.id]: userMessage }));
        } else {
           setVisualGenerationErrors(prev => ({ ...prev, [char.id]: t('personaForge.failedToGenerateVisual') }));
        }
        return; 
      } else if (type === 'consistency') {
        result = await checkCharacterConsistency(char, projectLang);
      } else if (type === 'archetype') {
        result = await analyzeCharacterArchetype(char, projectLang);
      } else {
        result = await suggestCharacterDetails(char, type, projectLang);
      }

      if (typeof result === 'string') { 
         setSuggestions([{ type, suggestion: result}]);
      } else {
         setSuggestions(result);
      }

      if (result && ( (Array.isArray(result) && result.length > 0) || typeof result === 'string' ) ) { 
        setIsSuggestionsModalOpen(true); 
      } else if (!result || (Array.isArray(result) && result.length === 0)) {
         setGlobalError(t('personaForge.failedToGetSuggestionsFor', { type }));
      }
    } catch (e: any) {
      if (type === 'visual') {
        setVisualGenerationErrors(prev => ({ ...prev, [char.id]: t('personaForge.errorFetchingSuggestions', { message: e.message }) }));
      } else {
        setGlobalError(t('personaForge.errorFetchingSuggestions', { message: e.message }));
        setSuggestions(null);
      }
    } finally {
      setLoading(false);
      if (type === 'visual') {
        setVisualGeneratingCharId(null);
      }
    }
  }, [currentProject, setLoading, setGlobalError, updateCharacterInCurrentProject, t]);

  const handleSuggestField = useCallback(async (fieldPath: string, currentFormData: Character, fieldLabel: string): Promise<string | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setGlobalError(null);
    try {
        const suggestion = await suggestSingleCharacterField(
            fieldPath, 
            currentFormData, 
            fieldLabel, 
            currentProject.language,
            currentProject.overallGenre,
            currentProject.targetAudience,
            currentProject.overallTone,
            currentProject.overallStyle
        );
        if (!suggestion) {
            setGlobalError(t('characterForm.aiCouldNotSuggestFor', { label: fieldLabel }));
        }
        return suggestion;
    } catch (e: any) {
        setGlobalError(t('characterForm.errorSuggesting', { label: fieldLabel, message: e.message }));
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setGlobalError, t]);

  const handleCharacterFormInternalPrefill = useCallback(async (): Promise<Partial<Character> | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setGlobalError(null);
    try {
        const prefillData = await prefillNewCharacterFormService(currentProject.language); 
        if (!prefillData) {
            setGlobalError(t('characterForm.aiCouldNotPrefill'));
        }
        return prefillData;
    } catch (e: any) {
        setGlobalError(t('characterForm.errorPrefilling', { message: e.message }));
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setGlobalError, t]);

  const handleExportCharacter = (character: Character) => {
    exportJsonToFile(character, `${character.name.replace(/\s+/g, '_')}_character.json`);
  };

  const handleImportSingleCharacter = async (event: React.ChangeEvent<HTMLInputElement>, characterId: string) => {
    if (event.target.files && event.target.files[0]) {
      try {
        setLoading(true);
        setGlobalError(null);
        const characterData = await importJsonFromFile(event.target.files[0]);
        updateCharacterFromJson(characterId, characterData as Partial<Character>);
      } catch (e: any) {
        setGlobalError(t('personaForge.errorImportingCharacter', { message: e.message }));
      } finally {
        setLoading(false);
        if (event.target) event.target.value = ''; 
      }
    }
  };
  
  const handleExportAllCharacters = () => {
    const characters = exportAllCharacters();
    if (characters && currentProject) {
      exportJsonToFile(characters, `${currentProject.name.replace(/\s+/g, '_')}_all_characters.json`);
    } else {
      setGlobalError(t('personaForge.errorNoCharactersToExport'));
    }
  };

  const handleImportAllCharacters = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      try {
        setLoading(true);
        setGlobalError(null);
        const charactersToImport = await importJsonFromFile(event.target.files[0]) as Character[];
        if (Array.isArray(charactersToImport)) {
          importCharacters(charactersToImport);
        } else {
          setGlobalError(t('personaForge.errorInvalidCharactersFile'));
        }
      } catch (e:any) {
        setGlobalError(t('personaForge.errorImportingCharacters', { message: e.message }));
      } finally {
        setLoading(false);
        if(event.target) event.target.value = ''; 
      }
    }
  };

  const handleShowVisualPrompt = useCallback((character: Character) => {
    if (!currentProject) return;
    const prompt = getCharacterVisualPrompt(character, currentProject.language);
    setPromptToDisplay(prompt);
    setPromptModalCharacterName(character.name);
    setCopySuccessMessage('');
    setIsPromptModalOpen(true);
  }, [currentProject]);

  const handleCopyPromptToClipboard = useCallback(() => {
    navigator.clipboard.writeText(promptToDisplay)
      .then(() => setCopySuccessMessage(t('personaForge.promptCopiedSuccess')))
      .catch(() => setCopySuccessMessage(t('personaForge.promptCopiedError')));
    setTimeout(() => setCopySuccessMessage(''), 3000);
  }, [promptToDisplay, t]);

  const handleCustomVisualFileSelected = useCallback(async (character: Character, file: File) => {
    if (!currentProject) return;
    setLoading(true);
    setGlobalError(null);
    setVisualGenerationErrors(prev => ({ ...prev, [character.id]: null }));

    try {
      if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) {
        throw new Error(t('personaForge.invalidImageFormatError'));
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
         throw new Error(t('personaForge.imageTooLargeError'));
      }

      const reader = new FileReader();
      reader.onloadend = async () => {
        const imageDataUrl = reader.result as string;
        await updateCharacterInCurrentProject({ ...character, visualReferenceUrl: imageDataUrl });
        setLoading(false);
      };
      reader.onerror = () => {
        throw new Error(t('personaForge.imageReadError'));
      };
      reader.readAsDataURL(file);
    } catch (e: any) {
      setGlobalError(t('personaForge.errorUploadingVisual', { message: e.message }));
      setVisualGenerationErrors(prev => ({ ...prev, [character.id]: t('personaForge.errorUploadingVisual', { message: e.message }) }));
      setLoading(false);
    }
  }, [currentProject, updateCharacterInCurrentProject, setLoading, setGlobalError, t]);

  // Enrich Character Modal Handlers
  const handleOpenEnrichModal = (character: Character) => {
    setCharacterToEnrich(character);
    setIsEnrichModalOpen(true);
    setGlobalError(null); 
  };

  const handleCloseEnrichModal = () => {
    setIsEnrichModalOpen(false);
    setCharacterToEnrich(null);
    setGlobalError(null);
  };

  const handleApplyEnrichmentUpdates = async (characterId: string, updates: Partial<Character>) => {
    setLoading(true);
    setGlobalError(null);
    try {
      updateCharacterFromJson(characterId, updates);
      handleCloseEnrichModal();
    } catch (e: any) {
      setGlobalError(t('enrichCharacterModal.errorApplyingUpdates', { message: e.message }));
    } finally {
      setLoading(false);
    }
  };


  if (!currentProject) {
    return <div className="text-center p-8 text-xl text-gray-400">{t('app.noProjectSelected')}</div>;
  }

  const characterForForm = selectedCharacterForEditing || prefilledDataForForm;

  const orderedCategoryKeys: CharacterCategory[] = [
    CharacterCategory.Protagonist,
    CharacterCategory.Antagonist,
    CharacterCategory.SupportingCharacter,
    CharacterCategory.Mentor,
    CharacterCategory.LoveInterest,
    CharacterCategory.SidekickCompanion,
    CharacterCategory.Foil,
    CharacterCategory.CatalystCharacter,
    CharacterCategory.SymbolicCharacter,
    CharacterCategory.BackgroundCharacterExtra,
  ];
  const predefinedEnumValues = Object.values(CharacterCategory) as string[];

  const groupedCharacters: Record<string, Character[]> = {};
  currentProject.characters.forEach(character => {
    const category = character.category;
    let groupKey: string;

    if (category && predefinedEnumValues.includes(category) && category !== CharacterCategory.Custom) {
        groupKey = category;
    } else { // Custom string, explicit CharacterCategory.Custom, undefined/null, or old enum value
        groupKey = 'customOrOther'; 
    }

    if (!groupedCharacters[groupKey]) {
        groupedCharacters[groupKey] = [];
    }
    groupedCharacters[groupKey].push(character);
  });


  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-indigo-400">{t('personaForge.title')}</h1>
        <div className="flex flex-wrap gap-2">
            <input type="file" accept=".json" ref={characterImportRef} onChange={handleImportAllCharacters} style={{ display: 'none' }} />
            <Button onClick={() => characterImportRef.current?.click()} leftIcon={<IconUpload className="w-4 h-4"/>} variant="secondary" size="sm" isLoading={loading && !visualGeneratingCharId}>{t('personaForge.importCharactersButton')}</Button>
            <Button onClick={handleExportAllCharacters} leftIcon={<IconDownload className="w-4 h-4"/>} variant="secondary" size="sm">{t('personaForge.exportCharactersButton')}</Button>
            <Button onClick={handleAddNewCharacter} leftIcon={<IconPlus className="w-5 h-5"/>} variant="primary" size="md">
              {t('personaForge.newCharacterButton')}
            </Button>
            <Button onClick={handleAddNewCharacterWithPrefill} leftIcon={<IconSparkles className="w-5 h-5"/>} variant="primary" size="md" isLoading={loading && isFormForNewCharacter && !isFormModalOpen && !visualGeneratingCharId}>
              {t('personaForge.newCharacterAiPrefillButton')}
            </Button>
        </div>
      </div>
      
      {globalContextError && <div className="mb-4 text-center p-2 text-red-400 bg-red-900 bg-opacity-50 rounded">{globalContextError.startsWith('AI Error:') || globalContextError.startsWith(t('app.error')) ? globalContextError : t('app.error') + ": " + globalContextError}</div>}


      <div className="mb-6 border-b border-gray-700">
        <nav className="flex space-x-4">
          <button
            onClick={() => setActiveTab('cards')}
            className={`py-2 px-3 text-sm font-medium flex items-center
                        ${activeTab === 'cards' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-gray-400 hover:text-gray-200'}`}
          >
            <IconUserCircle className="w-5 h-5 mr-2" /> {t('personaForge.tabCharacters')}
          </button>
          <button
            onClick={() => setActiveTab('relationships')}
            className={`py-2 px-3 text-sm font-medium flex items-center
                        ${activeTab === 'relationships' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-gray-400 hover:text-gray-200'}`}
          >
            <IconUsers className="w-5 h-5 mr-2" /> {t('personaForge.tabRelationshipGraph')}
          </button>
        </nav>
      </div>

      {activeTab === 'cards' && (
        currentProject.characters.length === 0 ? (
          <div className="text-center py-10 px-6 bg-gray-800 rounded-lg shadow">
            <IconUserCircle className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('personaForge.noCharactersYet')}</h3>
            <p className="text-gray-400 mb-4">{t('personaForge.noCharactersYetMessage')}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {orderedCategoryKeys.map(categoryKey => {
              const charactersInCategory = groupedCharacters[categoryKey as string];
              if (!charactersInCategory || charactersInCategory.length === 0) {
                return null;
              }
              // Construct the translation key for the category title
              // e.g., CharacterCategory.SupportingCharacter -> personaForge.categorySupportingCharacter
              const titleKey = `personaForge.category${categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1)}`;

              return (
                <div key={categoryKey}>
                  <h2 className="text-2xl font-semibold text-gray-300 mb-4 border-b border-gray-700 pb-2">{t(titleKey)}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {charactersInCategory.map(character => (
                      <CharacterCard 
                        key={character.id} 
                        character={character} 
                        onEdit={() => handleEditCharacter(character)}
                        onDelete={() => requestDeleteCharacter(character)}
                        onGetAiSuggestions={(type) => fetchAiSuggestions(character, type as any)}
                        onExport={() => handleExportCharacter(character)}
                        onImport={(e) => handleImportSingleCharacter(e, character.id)}
                        isGeneratingVisual={loading && visualGeneratingCharId === character.id}
                        visualGenerationError={visualGenerationErrors[character.id] || null}
                        onShowVisualPrompt={() => handleShowVisualPrompt(character)}
                        onCustomVisualFileSelected={(file) => handleCustomVisualFileSelected(character, file)}
                        onOpenEnrichModal={() => handleOpenEnrichModal(character)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            {groupedCharacters['customOrOther'] && groupedCharacters['customOrOther'].length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold text-gray-300 mb-4 border-b border-gray-700 pb-2">{t('personaForge.categoryCustomOrOther')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {groupedCharacters['customOrOther'].map(character => (
                     <CharacterCard 
                        key={character.id} 
                        character={character} 
                        onEdit={() => handleEditCharacter(character)}
                        onDelete={() => requestDeleteCharacter(character)}
                        onGetAiSuggestions={(type) => fetchAiSuggestions(character, type as any)}
                        onExport={() => handleExportCharacter(character)}
                        onImport={(e) => handleImportSingleCharacter(e, character.id)}
                        isGeneratingVisual={loading && visualGeneratingCharId === character.id}
                        visualGenerationError={visualGenerationErrors[character.id] || null}
                        onShowVisualPrompt={() => handleShowVisualPrompt(character)}
                        onCustomVisualFileSelected={(file) => handleCustomVisualFileSelected(character, file)}
                        onOpenEnrichModal={() => handleOpenEnrichModal(character)}
                      />
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
      
      {activeTab === 'relationships' && (
        <RelationshipGraph characters={currentProject.characters} />
      )}

      {isFormModalOpen && (
        <CharacterForm
          isOpen={isFormModalOpen}
          onClose={() => { setIsFormModalOpen(false); setSelectedCharacterForEditing(null); setPrefilledDataForForm(null); setGlobalError(null); }}
          character={characterForForm} 
          onSave={handleSaveCharacter}
          projectCharacters={currentProject.characters}
          onSuggestField={handleSuggestField}
          onPrefillForm={handleCharacterFormInternalPrefill} 
          isLoadingAi={loading && !visualGeneratingCharId} 
          aiError={globalContextError}
          isNewCharacterInstance={isFormForNewCharacter} 
        />
      )}

      {isEnrichModalOpen && characterToEnrich && (
        <EnrichCharacterModal
          isOpen={isEnrichModalOpen}
          onClose={handleCloseEnrichModal}
          character={characterToEnrich}
          onApplyUpdates={handleApplyEnrichmentUpdates}
          projectLanguage={currentProject.language}
          aiService={{ enrichCharacterFromText }}
          isLoadingGlobal={loading} 
          setLoadingGlobal={setLoading}
          setGlobalError={setGlobalError}
          globalError={globalContextError}
        />
      )}
      
      {isSuggestionsModalOpen && suggestions && suggestionType !== 'visual' && ( 
        <Modal 
            isOpen={isSuggestionsModalOpen} 
            onClose={() => setIsSuggestionsModalOpen(false)} 
            title={t('personaForge.aiSuggestionsTitle', {type: suggestionType})}
        >
            <ul className="space-y-3 max-h-96 overflow-y-auto">
                {suggestions.map((s, index) => (
                    <li key={index} className="p-3 bg-gray-700 rounded-md text-sm text-gray-200">
                        <strong className="capitalize text-indigo-400">{s.type}:</strong> {s.suggestion}
                    </li>
                ))}
            </ul>
             <div className="mt-6 flex justify-end">
                <Button onClick={() => setIsSuggestionsModalOpen(false)} variant="secondary">{t('modals.closeButton')}</Button>
            </div>
        </Modal>
      )}

      {isDeleteConfirmModalOpen && characterToDelete && (
        <Modal
          isOpen={isDeleteConfirmModalOpen}
          onClose={cancelDeleteCharacterAction}
          title={t('personaForge.confirmDeleteTitle')}
        >
          <div className="text-gray-300">
            <p className="mb-6">
              {t('personaForge.confirmDeleteMessage', { characterName: characterToDelete.name })}
            </p>
            <div className="flex justify-end space-x-3">
              <Button onClick={cancelDeleteCharacterAction} variant="secondary">
                {t('characterForm.cancelButton')}
              </Button>
              <Button onClick={confirmDeleteCharacterAction} variant="danger" leftIcon={<IconTrash className="w-4 h-4"/>} isLoading={loading && !visualGeneratingCharId}>
                {t('characterCard.deleteButton')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {isPromptModalOpen && (
        <Modal
            isOpen={isPromptModalOpen}
            onClose={() => setIsPromptModalOpen(false)}
            title={t('personaForge.visualPromptModalTitle', { characterName: promptModalCharacterName })}
            size="lg"
        >
            <div className="space-y-4">
                <pre className="bg-gray-900 text-gray-200 p-4 rounded-md text-sm overflow-x-auto whitespace-pre-wrap max-h-80">
                    {promptToDisplay}
                </pre>
                <div className="flex justify-end items-center gap-3">
                    {copySuccessMessage && <span className="text-xs text-green-400">{copySuccessMessage}</span>}
                    <Button onClick={handleCopyPromptToClipboard} variant="secondary" size="sm">
                        {t('personaForge.copyPromptButton')}
                    </Button>
                    <Button onClick={() => setIsPromptModalOpen(false)} variant="primary" size="sm">
                        {t('modals.closeButton')}
                    </Button>
                </div>
            </div>
        </Modal>
      )}

    </div>
  );
};

export default PersonaForge;
