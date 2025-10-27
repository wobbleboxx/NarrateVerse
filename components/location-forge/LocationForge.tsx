import React, { useState, useContext, useCallback, useRef } from 'react';
import { ProjectContext } from '../../contexts/ProjectContext';
import { Location, AiSuggestion, LocationType, initialLocationState, Language } from '../../types';
import LocationForm from './LocationForm';
import LocationCard from './LocationCard';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { IconPlus, IconSparkles, IconMapPin, IconUpload, IconDownload, IconTrash } from '../../constants';
import { 
    generateLocationVisual,
    getLocationVisualPrompt,
    suggestSingleLocationField,
    prefillNewLocationFormService,
    enrichLocationFromText // Added import
} from '../../services/geminiService';
import { exportJsonToFile, importJsonFromFile } from '../../services/fileUtils';
import { useTranslation } from '../../hooks/useTranslation';
import EnrichLocationModal from './EnrichLocationModal'; // Added import

const LocationForge: React.FC = () => {
  const { t } = useTranslation();
  const projectContext = useContext(ProjectContext);
  const { 
    currentProject, 
    addLocationToCurrentProject, 
    updateLocationInCurrentProject, 
    updateLocationFromJson,
    deleteLocationFromCurrentProject, 
    exportAllLocations,
    importLocations,
    setLoading, 
    setError: setGlobalError,
    loading, 
    error: globalContextError
  } = projectContext;
  
  const [selectedLocationForEditing, setSelectedLocationForEditing] = useState<Location | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isFormForNewLocation, setIsFormForNewLocation] = useState(false);
  const [prefilledDataForForm, setPrefilledDataForForm] = useState<Location | null>(null);

  const [isSuggestionsModalOpen, setIsSuggestionsModalOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<AiSuggestion[] | null>(null);
  const [suggestionType, setSuggestionType] = useState<string>('');
  
  const [isDeleteConfirmModalOpen, setIsDeleteConfirmModalOpen] = useState(false);
  const [locationToDelete, setLocationToDelete] = useState<Location | null>(null);
  const [visualGeneratingLocId, setVisualGeneratingLocId] = useState<string | null>(null);
  const [visualGenerationErrors, setVisualGenerationErrors] = useState<Record<string, string | null>>({});

  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [promptToDisplay, setPromptToDisplay] = useState('');
  const [promptModalLocationName, setPromptModalLocationName] = useState('');
  const [copySuccessMessage, setCopySuccessMessage] = useState('');

  const locationImportRef = useRef<HTMLInputElement>(null);

  // State for EnrichLocationModal
  const [isEnrichModalOpen, setIsEnrichModalOpen] = useState(false);
  const [locationToEnrich, setLocationToEnrich] = useState<Location | null>(null);


  const handleAddNewLocation = () => {
    setSelectedLocationForEditing(null);
    setPrefilledDataForForm(null);
    setIsFormForNewLocation(true);
    setIsFormModalOpen(true);
  };

  const handleAddNewLocationWithPrefill = async () => {
    if (!currentProject) return;
    setLoading(true);
    setGlobalError(null);
    setIsFormForNewLocation(true);
    try {
        const aiData = await prefillNewLocationFormService(currentProject.language);
        if (aiData) {
            const newId = `loc-new-${Date.now()}-${Math.random().toString(36).substring(2,7)}`;
            const fullPrefilledData: Location = {
                ...initialLocationState, 
                ...aiData,                
                id: newId,
                mapImageUrl: '',   
                moodBoardUrls: [],
            };
            fullPrefilledData.sensoryDetails = { ...initialLocationState.sensoryDetails, ...(aiData.sensoryDetails || {}) };
            if (!fullPrefilledData.keyFeatures) fullPrefilledData.keyFeatures = [];
            
            setSelectedLocationForEditing(null); 
            setPrefilledDataForForm(fullPrefilledData);
            setIsFormModalOpen(true);
        } else {
            setGlobalError(t('locationForm.aiCouldNotPrefill'));
            handleAddNewLocation();
        }
    } catch (e: any) {
        setGlobalError(t('locationForm.errorPrefilling', { message: e.message }));
        handleAddNewLocation(); 
    } finally {
        setLoading(false);
    }
  };

  const handleEditLocation = (location: Location) => {
    setSelectedLocationForEditing(location);
    setPrefilledDataForForm(null);
    setIsFormForNewLocation(false);
    setIsFormModalOpen(true);
  };

  const requestDeleteLocation = (location: Location) => {
    setLocationToDelete(location);
    setIsDeleteConfirmModalOpen(true);
  };

  const cancelDeleteLocationAction = () => {
    setIsDeleteConfirmModalOpen(false);
    setLocationToDelete(null);
  };

  const confirmDeleteLocationAction = async () => {
    if (!locationToDelete || !deleteLocationFromCurrentProject) return;
    try {
      await deleteLocationFromCurrentProject(locationToDelete.id);
    } catch (error: any) {
      setGlobalError(t('app.error') + `: Failed to delete location. ${error.message || String(error)}`);
    }
    cancelDeleteLocationAction(); 
  };

  const handleSaveLocation = async (locationData: Location) => {
    if (isFormForNewLocation) {
        const { id, mapImageUrl, moodBoardUrls, ...newLocData } = locationData;
        await addLocationToCurrentProject(newLocData as Omit<Location, 'id' | 'mapImageUrl' | 'moodBoardUrls'>);
    } else {
      await updateLocationInCurrentProject(locationData);
    }
    setIsFormModalOpen(false);
    setSelectedLocationForEditing(null);
    setPrefilledDataForForm(null);
  };
  
  const fetchAiSuggestionsForLocationVisual = useCallback(async (loc: Location) => {
    if (!currentProject) return;
    setLoading(true);
    setVisualGenerationErrors(prev => ({ ...prev, [loc.id]: null }));
    setVisualGeneratingLocId(loc.id);
    setSuggestionType('visual');

    try {
      const visualResult = await generateLocationVisual(loc, currentProject.language);
      if (visualResult.imageUrl) {
        await updateLocationInCurrentProject({ ...loc, mapImageUrl: visualResult.imageUrl });
      } else if (visualResult.error) {
        setVisualGenerationErrors(prev => ({ ...prev, [loc.id]: t('locationForge.visualGenerationGenericError', { apiMessage: visualResult.error.message }) }));
      } else {
         setVisualGenerationErrors(prev => ({ ...prev, [loc.id]: t('locationForge.failedToGenerateVisual') }));
      }
    } catch (e: any) {
      setVisualGenerationErrors(prev => ({ ...prev, [loc.id]: t('locationForge.errorFetchingVisual', { message: e.message }) }));
    } finally {
      setLoading(false);
      setVisualGeneratingLocId(null);
    }
  }, [currentProject, setLoading, updateLocationInCurrentProject, t]);

  const handleSuggestField = useCallback(async (fieldPath: string, currentFormData: Location, fieldLabel: string): Promise<string | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setGlobalError(null);
    try {
        const suggestion = await suggestSingleLocationField(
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
            setGlobalError(t('locationForm.aiCouldNotSuggestFor', { label: fieldLabel }));
        }
        return suggestion;
    } catch (e: any) {
        setGlobalError(t('locationForm.errorSuggesting', { label: fieldLabel, message: e.message }));
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setGlobalError, t]);

  const handleLocationFormInternalPrefill = useCallback(async (): Promise<Partial<Location> | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setGlobalError(null);
    try {
        const prefillData = await prefillNewLocationFormService(currentProject.language); 
        if (!prefillData) {
            setGlobalError(t('locationForm.aiCouldNotPrefill'));
        }
        return prefillData;
    } catch (e: any) {
        setGlobalError(t('locationForm.errorPrefilling', { message: e.message }));
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setGlobalError, t]);

  const handleExportLocation = (location: Location) => {
    exportJsonToFile(location, `${location.name.replace(/\s+/g, '_')}_location.json`);
  };

  const handleImportSingleLocation = async (event: React.ChangeEvent<HTMLInputElement>, locationId: string) => {
    if (event.target.files && event.target.files[0]) {
      try {
        setLoading(true);
        setGlobalError(null);
        const locationData = await importJsonFromFile<Partial<Location>>(event.target.files[0]);
        updateLocationFromJson(locationId, locationData);
      } catch (e: any) {
        setGlobalError(t('locationForge.errorImportingLocation', { message: e.message }));
      } finally {
        setLoading(false);
        if (event.target) event.target.value = ''; 
      }
    }
  };
  
  const handleExportAllLocations = () => {
    const locations = exportAllLocations();
    if (locations && currentProject) {
      exportJsonToFile(locations, `${currentProject.name.replace(/\s+/g, '_')}_all_locations.json`);
    } else {
      setGlobalError(t('locationForge.errorNoLocationsToExport'));
    }
  };

  const handleImportAllLocations = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      try {
        setLoading(true);
        setGlobalError(null);
        const locationsToImport = await importJsonFromFile<Location[]>(event.target.files[0]);
        if (Array.isArray(locationsToImport)) {
          importLocations(locationsToImport);
        } else {
          setGlobalError(t('locationForge.errorInvalidLocationsFile'));
        }
      } catch (e:any) {
        setGlobalError(t('locationForge.errorImportingLocations', { message: e.message }));
      } finally {
        setLoading(false);
        if(event.target) event.target.value = ''; 
      }
    }
  };

  const handleShowVisualPrompt = useCallback((location: Location) => {
    if (!currentProject) return;
    const prompt = getLocationVisualPrompt(location, currentProject.language);
    setPromptToDisplay(prompt);
    setPromptModalLocationName(location.name);
    setCopySuccessMessage('');
    setIsPromptModalOpen(true);
  }, [currentProject]);

  const handleCopyPromptToClipboard = useCallback(() => {
    navigator.clipboard.writeText(promptToDisplay)
      .then(() => setCopySuccessMessage(t('locationForge.promptCopiedSuccess'))) 
      .catch(() => setCopySuccessMessage(t('locationForge.promptCopiedError'))); 
    setTimeout(() => setCopySuccessMessage(''), 3000);
  }, [promptToDisplay, t]);

  const handleCustomVisualFileSelected = useCallback(async (location: Location, file: File) => {
    if (!currentProject) return;
    setLoading(true);
    setGlobalError(null);
    setVisualGenerationErrors(prev => ({ ...prev, [location.id]: null }));

    try {
      if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) {
        throw new Error(t('locationForge.invalidImageFormatError')); 
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
         throw new Error(t('locationForge.imageTooLargeError')); 
      }

      const reader = new FileReader();
      reader.onloadend = async () => {
        const imageDataUrl = reader.result as string;
        await updateLocationInCurrentProject({ ...location, mapImageUrl: imageDataUrl });
        setLoading(false);
      };
      reader.onerror = () => {
        throw new Error(t('locationForge.imageReadError')); 
      };
      reader.readAsDataURL(file);
    } catch (e: any) {
      setGlobalError(t('locationForge.errorUploadingVisual', { message: e.message }));
      setVisualGenerationErrors(prev => ({ ...prev, [location.id]: t('locationForge.errorUploadingVisual', { message: e.message }) }));
      setLoading(false);
    }
  }, [currentProject, updateLocationInCurrentProject, setLoading, setGlobalError, t]);

  // Enrich Location Modal Handlers
  const handleOpenEnrichModal = (location: Location) => {
    setLocationToEnrich(location);
    setIsEnrichModalOpen(true);
    setGlobalError(null); 
  };

  const handleCloseEnrichModal = () => {
    setIsEnrichModalOpen(false);
    setLocationToEnrich(null);
    setGlobalError(null);
  };

  const handleApplyEnrichmentUpdates = async (locationId: string, updates: Partial<Location>) => {
    setLoading(true);
    setGlobalError(null);
    try {
      updateLocationFromJson(locationId, updates);
      handleCloseEnrichModal();
    } catch (e: any) {
      setGlobalError(t('enrichLocationModal.errorApplyingUpdates', { message: e.message }));
    } finally {
      setLoading(false);
    }
  };


  if (!currentProject) {
    return <div className="text-center p-8 text-xl text-gray-400">{t('app.noProjectSelected')}</div>;
  }

  const locationForForm = selectedLocationForEditing || prefilledDataForForm;

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-indigo-400">{t('locationForge.title')}</h1>
        <div className="flex flex-wrap gap-2">
            <input type="file" accept=".json" ref={locationImportRef} onChange={handleImportAllLocations} style={{ display: 'none' }} />
            <Button onClick={() => locationImportRef.current?.click()} leftIcon={<IconUpload className="w-4 h-4"/>} variant="secondary" size="sm" isLoading={loading && !visualGeneratingLocId}>{t('locationForge.importLocationsButton')}</Button>
            <Button onClick={handleExportAllLocations} leftIcon={<IconDownload className="w-4 h-4"/>} variant="secondary" size="sm">{t('locationForge.exportLocationsButton')}</Button>
            <Button onClick={handleAddNewLocation} leftIcon={<IconPlus className="w-5 h-5"/>} variant="primary" size="md">
              {t('locationForge.newLocationButton')}
            </Button>
            <Button onClick={handleAddNewLocationWithPrefill} leftIcon={<IconSparkles className="w-5 h-5"/>} variant="primary" size="md" isLoading={loading && isFormForNewLocation && !isFormModalOpen && !visualGeneratingLocId}>
              {t('locationForge.newLocationAiPrefillButton')}
            </Button>
        </div>
      </div>
      
      {globalContextError && <div className="mb-4 text-center p-2 text-red-400 bg-red-900 bg-opacity-50 rounded">{globalContextError.startsWith('AI Error:') || globalContextError.startsWith(t('app.error')) ? globalContextError : t('app.error') + ": " + globalContextError}</div>}

      {currentProject.locations.length === 0 ? (
        <div className="text-center py-10 px-6 bg-gray-800 rounded-lg shadow">
          <IconMapPin className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('locationForge.noLocationsYet')}</h3>
          <p className="text-gray-400 mb-4">{t('locationForge.noLocationsYetMessage')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentProject.locations.map(location => (
            <LocationCard 
              key={location.id} 
              location={location} 
              onEdit={() => handleEditLocation(location)}
              onDelete={() => requestDeleteLocation(location)}
              onGenerateVisual={() => fetchAiSuggestionsForLocationVisual(location)}
              onExport={() => handleExportLocation(location)}
              onImport={(e) => handleImportSingleLocation(e, location.id)}
              isGeneratingVisual={loading && visualGeneratingLocId === location.id}
              visualGenerationError={visualGenerationErrors[location.id] || null}
              onShowVisualPrompt={() => handleShowVisualPrompt(location)}
              onCustomVisualFileSelected={(file) => handleCustomVisualFileSelected(location, file)}
              onOpenEnrichModal={() => handleOpenEnrichModal(location)} // Pass handler
            />
          ))}
        </div>
      )}
      
      {isFormModalOpen && (
        <LocationForm
          isOpen={isFormModalOpen}
          onClose={() => { setIsFormModalOpen(false); setSelectedLocationForEditing(null); setPrefilledDataForForm(null); setGlobalError(null); }}
          location={locationForForm} 
          onSave={handleSaveLocation}
          onSuggestField={handleSuggestField}
          onPrefillForm={handleLocationFormInternalPrefill} 
          isLoadingAi={loading && !visualGeneratingLocId} 
          aiError={globalContextError}
          isNewLocationInstance={isFormForNewLocation} 
        />
      )}

      {isEnrichModalOpen && locationToEnrich && currentProject && (
        <EnrichLocationModal
          isOpen={isEnrichModalOpen}
          onClose={handleCloseEnrichModal}
          location={locationToEnrich}
          onApplyUpdates={handleApplyEnrichmentUpdates}
          projectLanguage={currentProject.language}
          aiService={{ enrichLocationFromText }}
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
            title={t('locationForge.aiSuggestionsTitle', {type: suggestionType})}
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

      {isDeleteConfirmModalOpen && locationToDelete && (
        <Modal
          isOpen={isDeleteConfirmModalOpen}
          onClose={cancelDeleteLocationAction}
          title={t('locationForge.confirmDeleteTitle')}
        >
          <div className="text-gray-300">
            <p className="mb-6">
              {t('locationForge.confirmDeleteMessage', { locationName: locationToDelete.name })}
            </p>
            <div className="flex justify-end space-x-3">
              <Button onClick={cancelDeleteLocationAction} variant="secondary">
                {t('characterForm.cancelButton')}
              </Button>
              <Button onClick={confirmDeleteLocationAction} variant="danger" leftIcon={<IconTrash className="w-4 h-4"/>} isLoading={loading && !visualGeneratingLocId}>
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
            title={t('locationForge.visualPromptModalTitle', { locationName: promptModalLocationName })}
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

export default LocationForge;