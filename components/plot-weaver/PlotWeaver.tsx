
import React, { useState, useContext, useCallback, useRef } from 'react';
import { ProjectContext } from '../../contexts/ProjectContext';
import { StoryConfig, Character, StoryOutputItem, AiSuggestion, Location, StoryLengthScope } from '../../types';
import StoryConfigForm from './StoryConfigForm';
import StoryOutputDisplay from './StoryOutputDisplay';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { IconSparkles, IconPlus, IconUpload, IconDownload, IconPencil, IconTrash, IconListBullet, IconBook } from '../../constants';
import { generateStoryService, suggestSingleStoryField, prefillNewStoryForm } from '../../services/geminiService'; // Corrected generateStoryService import
import { exportJsonToFile, importJsonFromFile } from '../../services/fileUtils';
import { useTranslation } from '../../hooks/useTranslation';

type PlotWeaverTab = 'storyList' | 'plotOverview';

const PlotWeaver: React.FC = () => {
  const { t, language: uiLanguage } = useTranslation();
  const { 
    currentProject, 
    addStoryToCurrentProject, 
    exportAllStories,
    importStories,
    deleteStoryFromCurrentProject,
    setLoading, 
    setError, 
    loading, 
    error: contextError,
    updateStoryInCurrentProject 
  } = useContext(ProjectContext);
  
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [currentStoryOutput, setCurrentStoryOutput] = useState<StoryOutputItem | null>(null);
  const [storyToModifyConfig, setStoryToModifyConfig] = useState<StoryOutputItem | null>(null);
  
  const [isSuggestionsModalOpen, setIsSuggestionsModalOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<AiSuggestion[] | null>(null);
  const [suggestionType, setSuggestionType] = useState<string>('');
  const storyImportRef = useRef<HTMLInputElement>(null);

  const [storyToDelete, setStoryToDelete] = useState<StoryOutputItem | null>(null);
  const [isDeleteStoryConfirmModalOpen, setIsDeleteStoryConfirmModalOpen] = useState(false);

  const [isContinuousMode, setIsContinuousMode] = useState(false);
  const [activeTab, setActiveTab] = useState<PlotWeaverTab>('storyList');


  const handleGenerateStory = useCallback(async (config: StoryConfig) => {
    if (!currentProject) return;
    setLoading(true);
    setError(null);
    
    try {
      let storyTitle = config.title?.trim(); 

      if (!storyTitle) { 
        const projectGenreDisplay = currentProject.overallGenre ? t(`enums.Genre.${String(currentProject.overallGenre).replace(/-/g, '')}`) : t('plotWeaver.unknownGenre');
        storyTitle = t('plotWeaver.generatedStoryDefaultTitle', {
            genres: projectGenreDisplay, 
            date: new Date().toLocaleDateString(currentProject.language)
        });
      }

      let previousStoryContext: { prose: string; previousTitles?: string[] } | undefined = undefined;
      if (isContinuousMode && !storyToModifyConfig) { // Context only for new stories in continuous mode
        const sortedProjectStories = [...currentProject.stories].sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());
        if (sortedProjectStories.length > 0) {
          const lastStory = sortedProjectStories[0];
          const mainVariationIndex = 
            typeof lastStory.selectedVariationIndex === 'number' &&
            lastStory.selectedVariationIndex >= 0 &&
            lastStory.selectedVariationIndex < (lastStory.variations?.length || 0)
            ? lastStory.selectedVariationIndex
            : 0;
          
          if (lastStory.variations && lastStory.variations[mainVariationIndex]) {
            previousStoryContext = { prose: lastStory.variations[mainVariationIndex] };
          }

          if (sortedProjectStories.length > 1) {
            previousStoryContext = {
                ...(previousStoryContext || { prose: '' }), 
                previousTitles: sortedProjectStories.slice(1, 4).map(s => s.title) 
            };
          }
        }
      }


      if (storyToModifyConfig) {
        const updatedStoryItem: StoryOutputItem = {
          ...storyToModifyConfig,
          config: config, 
          title: storyTitle, 
          variations: storyToModifyConfig.variations, 
          selectedVariationIndex: storyToModifyConfig.selectedVariationIndex,
          generatedAt: new Date(), 
        };
        await updateStoryInCurrentProject(updatedStoryItem);
        setCurrentStoryOutput(updatedStoryItem);
        setStoryToModifyConfig(null); 
      } else {
        const rawVariations = await generateStoryService( 
          config, 
          currentProject.characters,
          currentProject.locations,
          currentProject.overallGenre, 
          currentProject.overallTone,
          currentProject.overallStyle,
          currentProject.targetAudience,
          currentProject.language,
          previousStoryContext 
        );

        const filteredVariations = rawVariations ? rawVariations.filter(v => v && v.trim() !== "") : [];

        if (filteredVariations && filteredVariations.length > 0) {
          const newStoryItemData = {
            config,
            title: storyTitle,
            variations: filteredVariations,
          };
          const savedStoryItem = await addStoryToCurrentProject(newStoryItemData);
          if (savedStoryItem) {
            setCurrentStoryOutput(savedStoryItem);
          }
        } else {
          setError(t('plotWeaver.failedToGenerateVariations'));
        }
      }
      setIsConfigModalOpen(false); 
    } catch (e: any) {
      if (storyToModifyConfig) {
        setError(t('plotWeaver.errorUpdatingStoryConfig', { message: e.message }));
      } else {
        setError(t('plotWeaver.errorGeneratingStory', { message: e.message }));
      }
    } finally {
      setLoading(false);
    }
  }, [currentProject, addStoryToCurrentProject, updateStoryInCurrentProject, setLoading, setError, t, storyToModifyConfig, isContinuousMode]);

  const handleOpenNewStoryForm = () => {
    setStoryToModifyConfig(null); 
    setIsConfigModalOpen(true);
  };

  const handleModifyStoryConfig = (story: StoryOutputItem) => {
    setStoryToModifyConfig(story);
    setIsConfigModalOpen(true);
  };
  
  const handleSuggestStoryField = useCallback(async (fieldPath: string, currentFormData: StoryConfig, fieldLabel: string): Promise<string | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setError(null);
    try {
        const suggestion = await suggestSingleStoryField(
            fieldPath, 
            currentFormData, 
            fieldLabel, 
            currentProject.language,
            currentProject.targetAudience,
            currentProject.overallTone,
            currentProject.overallStyle
        );
        if (!suggestion) {
            setError(t('characterForm.aiCouldNotSuggestFor', { label: fieldLabel })); 
        }
        return suggestion;
    } catch (e: any) {
        setError(t('characterForm.errorSuggesting', { label: fieldLabel, message: e.message })); 
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setError, t]);

  const handlePrefillStoryForm = useCallback(async (): Promise<Partial<StoryConfig> | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setError(null);
    try {
        const prefillData = await prefillNewStoryForm(
            currentProject.language,
            currentProject.overallGenre,
            currentProject.targetAudience,
            currentProject.overallTone,
            currentProject.overallStyle
        );
        if (!prefillData) {
            setError(t('storyConfigForm.aiCouldNotPrefill'));
        }
        return prefillData;
    } catch (e: any) {
        setError(t('storyConfigForm.errorPrefilling', { message: e.message }));
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setError, t]);

  const fetchPlotAiSuggestions = useCallback(async (story: StoryOutputItem, type: 'plot_points' | 'dialogue_helper' | 'pacing_control') => {
    if (!currentProject) return;
    setLoading(true);
    setError(null);
    setSuggestions([{type: type, suggestion: t('storyOutputDisplay.suggestionPlaceholder', {type, title: story.title})}]);
    setSuggestionType(type);
    setIsSuggestionsModalOpen(true);
    setLoading(false);
  }, [currentProject, setLoading, setError, t]);

  const handleExportAllStories = () => {
    const stories = exportAllStories();
    if (stories && currentProject) {
      exportJsonToFile(stories, `${currentProject.name.replace(/\s+/g, '_')}_all_stories.json`);
    } else {
      setError(t('plotWeaver.errorNoStoriesToExport'));
    }
  };

  const handleImportAllStories = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      try {
        setLoading(true);
        setError(null);
        const storiesToImport = await importJsonFromFile(event.target.files[0]) as StoryOutputItem[];
        if (Array.isArray(storiesToImport)) {
          importStories(storiesToImport);
        } else {
          setError(t('plotWeaver.errorInvalidStoriesFile'));
        }
      } catch (e:any) {
        setError(t('plotWeaver.errorImportingStories', { message: e.message }));
      } finally {
        setLoading(false);
        if(event.target) event.target.value = ''; 
      }
    }
  };

  const handleSaveStoryEdits = async (updatedStory: StoryOutputItem) => {
    if (!currentProject || !updateStoryInCurrentProject) return;
    setLoading(true);
    setError(null);
    try {
      await updateStoryInCurrentProject(updatedStory);
      setCurrentStoryOutput(updatedStory); 
    } catch (e: any) {
      setError(t('plotWeaver.errorSavingStoryEdits', { message: e.message }));
    } finally {
      setLoading(false);
    }
  };

  const handleCloseStoryDisplay = useCallback(() => {
    setCurrentStoryOutput(null);
  }, []);

  const handleCloseConfigModal = () => {
    setIsConfigModalOpen(false);
    setError(null);
    setStoryToModifyConfig(null); 
  };

  const handleGenerateSingleVariationForStory = useCallback(async (storyItem: StoryOutputItem) => {
    if (!currentProject || !updateStoryInCurrentProject) return;
    setLoading(true);
    setError(null);
    try {
      const newVariationsArray = await generateStoryService(
        storyItem.config,
        currentProject.characters,
        currentProject.locations, 
        currentProject.overallGenre, 
        currentProject.overallTone,
        currentProject.overallStyle,
        currentProject.targetAudience,
        currentProject.language
      );
      
      const filteredNewVariations = newVariationsArray ? newVariationsArray.filter(v => v && v.trim() !== "") : [];

      if (filteredNewVariations && filteredNewVariations.length > 0) {
        const newVariationToAdd = filteredNewVariations[0]; 
        const updatedStory: StoryOutputItem = {
          ...storyItem,
          variations: [...storyItem.variations, newVariationToAdd],
          generatedAt: new Date() 
        };
        await updateStoryInCurrentProject(updatedStory);
        setCurrentStoryOutput(updatedStory);
      } else {
        setError(t('storyOutputDisplay.errorGeneratingSingleVariation'));
      }
    } catch (e: any) {
      setError(t('storyOutputDisplay.errorGeneratingSingleVariationWithMessage', { message: e.message }));
    } finally {
      setLoading(false);
    }
  }, [currentProject, updateStoryInCurrentProject, setLoading, setError, t]);

  const requestDeleteStory = (story: StoryOutputItem) => {
    setStoryToDelete(story);
    setIsDeleteStoryConfirmModalOpen(true);
  };

  const cancelDeleteStoryAction = () => {
    setIsDeleteStoryConfirmModalOpen(false);
    setStoryToDelete(null);
  };

  const confirmDeleteStoryAction = async () => {
    if (!storyToDelete || !deleteStoryFromCurrentProject) return;
    setLoading(true);
    setError(null);
    try {
      await deleteStoryFromCurrentProject(storyToDelete.id);
      if (currentStoryOutput?.id === storyToDelete.id) {
        setCurrentStoryOutput(null);
      }
      setStoryToDelete(null);
      setIsDeleteStoryConfirmModalOpen(false);
    } catch (e: any) {
      setError(t('plotWeaver.errorDeletingStory', { message: e.message }));
    } finally {
      setLoading(false);
    }
  };


  if (!currentProject) {
    return <div className="text-center p-8 text-xl text-gray-400">{t('app.noProjectSelected')}</div>;
  }
  
  const sortedStoriesForList = [...currentProject.stories].sort((a,b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());
  const sortedStoriesForOverview = [...currentProject.stories].sort((a,b) => new Date(a.generatedAt).getTime() - new Date(b.generatedAt).getTime());
  const configModalTitle = storyToModifyConfig ? t('plotWeaver.modifyConfigTitle') : t('storyConfigForm.title');

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-indigo-400">{t('plotWeaver.title')}</h1>
      </div>
      {contextError && <div className="mb-4 text-center p-2 text-red-400 bg-red-900 bg-opacity-50 rounded">{contextError.startsWith('AI Error') || contextError.startsWith(t('app.error')) ? contextError : t('app.error') + ": " + contextError}</div>}

      <div className="mb-6 border-b border-gray-700">
        <nav className="flex space-x-4">
          <button
            onClick={() => setActiveTab('storyList')}
            className={`py-2 px-3 text-sm font-medium flex items-center
                        ${activeTab === 'storyList' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-gray-400 hover:text-gray-200'}`}
          >
            <IconListBullet className="w-5 h-5 mr-2" /> {t('plotWeaver.tabStoryList')}
          </button>
          <button
            onClick={() => setActiveTab('plotOverview')}
            className={`py-2 px-3 text-sm font-medium flex items-center
                        ${activeTab === 'plotOverview' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'text-gray-400 hover:text-gray-200'}`}
          >
            <IconBook className="w-5 h-5 mr-2" /> {t('plotWeaver.tabPlotOverview')}
          </button>
        </nav>
      </div>

      {activeTab === 'storyList' && (
        <>
          <div className="flex items-center space-x-2 mb-6">
              <input type="file" accept=".json" ref={storyImportRef} onChange={handleImportAllStories} style={{ display: 'none' }} />
              <Button onClick={() => storyImportRef.current?.click()} leftIcon={<IconUpload className="w-4 h-4"/>} variant="secondary" size="sm" isLoading={loading}>{t('plotWeaver.importStoriesButton')}</Button>
              <Button onClick={handleExportAllStories} leftIcon={<IconDownload className="w-4 h-4"/>} variant="secondary" size="sm">{t('plotWeaver.exportStoriesButton')}</Button>
              <div className="flex items-center ml-auto">
                  <input
                      type="checkbox"
                      id="continuousModeCheckbox"
                      checked={isContinuousMode}
                      onChange={(e) => setIsContinuousMode(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500 focus:ring-offset-gray-800 mr-2"
                  />
                  <label htmlFor="continuousModeCheckbox" className="text-sm text-gray-300 cursor-pointer">
                      {t('plotWeaver.continuousModeLabel')}
                  </label>
                  <Button onClick={handleOpenNewStoryForm} leftIcon={<IconPlus className="w-5 h-5" />} className="ml-4">
                    {t('plotWeaver.newStoryButton')}
                  </Button>
              </div>
          </div>
          
          {isConfigModalOpen && (
            <StoryConfigForm
              isOpen={isConfigModalOpen}
              onClose={handleCloseConfigModal}
              characters={currentProject.characters}
              locations={currentProject.locations} 
              onGenerate={handleGenerateStory}
              onSuggestField={handleSuggestStoryField}
              onPrefillForm={handlePrefillStoryForm}
              isLoadingAi={loading}
              aiError={contextError}
              storyBeingModified={storyToModifyConfig}
              modalTitle={configModalTitle} 
            />
          )}

          {sortedStoriesForList.length === 0 && !currentStoryOutput && (
            <div className="text-center py-10 px-6 bg-gray-800 rounded-lg shadow">
              <IconSparkles className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('plotWeaver.noStoriesYet')}</h3>
              <p className="text-gray-400 mb-4">{t('plotWeaver.noStoriesYetMessage')}</p>
            </div>
          )}

          {currentStoryOutput && (
            <div className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-100 mb-3">{t('plotWeaver.currentStoryTitle', { title: currentStoryOutput.title })}</h2>
                <StoryOutputDisplay 
                    storyOutput={currentStoryOutput} 
                    onGetAiSuggestions={fetchPlotAiSuggestions}
                    onSaveEdits={handleSaveStoryEdits} 
                    onCloseDisplay={handleCloseStoryDisplay}
                    onAddVariation={handleGenerateSingleVariationForStory}
                    isLoadingAi={loading}
                />
            </div>
          )}
          
          {sortedStoriesForList.filter(s => s.id !== currentStoryOutput?.id).length > 0 && (
            <div>
                <h2 className="text-2xl font-semibold text-gray-100 mb-4 border-t border-gray-700 pt-6">{t('plotWeaver.previousStoriesTitle')}</h2>
                <div className="space-y-6">
                {sortedStoriesForList.filter(s => s.id !== currentStoryOutput?.id).map(story => (
                    <div key={story.id} className="bg-gray-800 p-4 rounded-lg shadow">
                        <h3 className="text-xl font-semibold text-indigo-300 mb-2">{story.title}</h3>
                        <p className="text-sm text-gray-400 mb-1">
                            {t('enums.Genre.label', {context: 'plural'})}: {(story.config.genre && story.config.genre.length > 0 ? story.config.genre.map(g => t(`enums.Genre.${g.replace(/-/g, '')}`)).join(', ') : (currentProject.overallGenre ? t(`enums.Genre.${String(currentProject.overallGenre).replace(/-/g, '')}`) : t('characterCard.na')))} | {t('enums.StoryLengthScope.label')}: {t(`enums.StoryLengthScope.${story.config.lengthScope.replace(/-/g, '').replace(/\s+/g, '')}`) || t('characterCard.na')}
                        </p>
                        <p className="text-sm text-gray-400 mb-2 truncate">
                            {t('storyConfigForm.themesLabel')}: {story.config.themes || t('characterCard.na')}
                        </p>
                        <div className="flex justify-between items-center mt-3">
                            <div className="flex space-x-2">
                                <Button onClick={() => setCurrentStoryOutput(story)} variant="secondary" size="sm">{t('plotWeaver.viewStoryButton')}</Button>
                                <Button onClick={() => handleModifyStoryConfig(story)} variant="ghost" size="sm" leftIcon={<IconPencil className="w-4 h-4"/>}>{t('plotWeaver.modifyButton')}</Button>
                            </div>
                            <Button 
                                onClick={() => requestDeleteStory(story)} 
                                variant="danger" 
                                size="sm" 
                                className="!p-1.5"
                                title={t('plotWeaver.deleteStoryTitle')}
                            >
                                <IconTrash className="w-4 h-4"/>
                            </Button>
                        </div>
                    </div>
                ))}
                </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'plotOverview' && (
        <div className="bg-gray-800 p-4 sm:p-6 rounded-lg shadow">
            {sortedStoriesForOverview.length === 0 ? (
                <div className="text-center py-10">
                    <IconBook className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('plotWeaver.noStoriesForOverview')}</h3>
                    <p className="text-gray-400">{t('plotWeaver.noStoriesYetMessage')}</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {sortedStoriesForOverview.map((story, idx) => {
                        const selectedVariationText = story.variations[story.selectedVariationIndex] || story.variations[0] || t('plotWeaver.noVariationSelected');
                        return (
                            <div key={story.id}>
                                <h3 className="text-2xl font-semibold text-indigo-300 mb-3">{story.title}</h3>
                                <div 
                                    className="text-gray-200 leading-relaxed whitespace-pre-wrap prose prose-sm prose-invert max-w-none"
                                    dangerouslySetInnerHTML={{ __html: selectedVariationText.replace(/\n/g, '<br />') }} // Basic rendering, consider markdown if needed
                                />
                                {idx < sortedStoriesForOverview.length - 1 && (
                                    <hr className="my-8 border-gray-700" />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
      )}


      {isSuggestionsModalOpen && suggestions && (
        <Modal 
            isOpen={isSuggestionsModalOpen} 
            onClose={() => setIsSuggestionsModalOpen(false)} 
            title={t('personaForge.aiSuggestionsTitle', { type: suggestionType })}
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

      {isDeleteStoryConfirmModalOpen && storyToDelete && (
        <Modal
          isOpen={isDeleteStoryConfirmModalOpen}
          onClose={cancelDeleteStoryAction}
          title={t('plotWeaver.confirmDeleteStoryTitle')}
        >
          <div className="text-gray-300">
            <p className="mb-6">
              {t('plotWeaver.confirmDeleteStoryMessage', { storyTitle: storyToDelete.title })}
            </p>
            <div className="flex justify-end space-x-3">
              <Button onClick={cancelDeleteStoryAction} variant="secondary" disabled={loading}>
                {t('characterForm.cancelButton')}
              </Button>
              <Button onClick={confirmDeleteStoryAction} variant="danger" leftIcon={<IconTrash className="w-4 h-4"/>} isLoading={loading}>
                {t('characterCard.deleteButton')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default PlotWeaver;