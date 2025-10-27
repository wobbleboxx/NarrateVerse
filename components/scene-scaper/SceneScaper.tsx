
import React, { useState, useContext, useCallback, useRef } from 'react';
import { ProjectContext } from '../../contexts/ProjectContext';
import { ImageConfig, GeneratedImageItem } from '../../types';
import ImageConfigForm from './ImageConfigForm';
import ImageDisplay from './ImageDisplay';
import Button from '../ui/Button';
import { IconPlus, IconPhoto, IconUpload, IconDownload } from '../../constants';
import { generateSceneImage, suggestSingleImageField, prefillNewImageForm } from '../../services/geminiService';
import { exportJsonToFile, importJsonFromFile } from '../../services/fileUtils';
import { useTranslation } from '../../hooks/useTranslation';

const SceneScaper: React.FC = () => {
  const { t } = useTranslation();
  const { 
    currentProject, 
    addImageToCurrentProject, 
    exportAllImages,
    importImages,
    setLoading, 
    setError, 
    loading, 
    error: contextError 
  } = useContext(ProjectContext);
  
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const imageImportRef = useRef<HTMLInputElement>(null);

  const handleGenerateImage = useCallback(async (config: ImageConfig) => {
    if (!currentProject) return;
    setLoading(true);
    setError(null);
    try {
      const imageUrl = await generateSceneImage(
        config, 
        currentProject.characters, 
        currentProject.targetAudience,
        currentProject.language,
        currentProject.locations // Pass locations
      );
      if (imageUrl) {
        addImageToCurrentProject({
          config,
          promptUsed: `${t('imageDisplay.styleLabel')}: ${t(`enums.ArtStyle.${config.artStyle.replace(/-/g, '')}`)}, ${t('imageConfigForm.storyContextLabel').replace('*','')}: ${config.storyContext.substring(0,50)}...`,
          imageUrl,
        });
        setIsConfigModalOpen(false);
      } else {
        setError(t('sceneScaper.failedToGenerateImage'));
      }
    } catch (e: any) {
      setError(t('sceneScaper.errorGeneratingImage', { message: e.message }));
    } finally {
      setLoading(false);
    }
  }, [currentProject, addImageToCurrentProject, setLoading, setError, t]);

  const handleOpenNewImageForm = () => {
    setIsConfigModalOpen(true);
  };

  const handleSuggestImageField = useCallback(async (fieldPath: string, currentFormData: ImageConfig, fieldLabel: string): Promise<string | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setError(null);
    try {
        const suggestion = await suggestSingleImageField(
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

  const handlePrefillImageForm = useCallback(async (): Promise<Partial<ImageConfig> | null> => {
    if (!currentProject) return null;
    setLoading(true);
    setError(null);
    try {
        const prefillData = await prefillNewImageForm(currentProject.language);
        if (!prefillData) {
            setError(t('characterForm.aiCouldNotPrefill'));
        }
        return prefillData;
    } catch (e: any) {
        setError(t('characterForm.errorPrefilling', { message: e.message }));
        return null;
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setError, t]);

  const handleExportAllImages = () => {
    const images = exportAllImages();
    if (images && currentProject) {
      exportJsonToFile(images, `${currentProject.name.replace(/\s+/g, '_')}_all_images.json`);
    } else {
      setError(t('sceneScaper.errorNoImagesToExport'));
    }
  };

  const handleImportAllImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      try {
        setLoading(true);
        setError(null);
        const imagesToImport = await importJsonFromFile(event.target.files[0]) as GeneratedImageItem[];
        if (Array.isArray(imagesToImport)) {
          importImages(imagesToImport);
        } else {
          setError(t('sceneScaper.errorInvalidImagesFile'));
        }
      } catch (e:any) {
        setError(t('sceneScaper.errorImportingImages', { message: e.message }));
      } finally {
        setLoading(false);
        if(event.target) event.target.value = ''; 
      }
    }
  };

  if (!currentProject) {
    return <div className="text-center p-8 text-xl text-gray-400">{t('app.noProjectSelected')}</div>;
  }
  
  const sortedImages = currentProject.images.sort((a,b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-indigo-400">{t('sceneScaper.title')}</h1>
        <div className="flex space-x-2">
            <input type="file" accept=".json" ref={imageImportRef} onChange={handleImportAllImages} style={{ display: 'none' }} />
            <Button onClick={() => imageImportRef.current?.click()} leftIcon={<IconUpload className="w-4 h-4"/>} variant="secondary" size="sm" isLoading={loading}>{t('sceneScaper.importImagesButton')}</Button>
            <Button onClick={handleExportAllImages} leftIcon={<IconDownload className="w-4 h-4"/>} variant="secondary" size="sm">{t('sceneScaper.exportImagesButton')}</Button>
            <Button onClick={handleOpenNewImageForm} leftIcon={<IconPlus className="w-5 h-5" />}>
              {t('sceneScaper.newImageButton')}
            </Button>
        </div>
      </div>
      {contextError && <div className="mb-4 text-center p-2 text-red-400 bg-red-900 bg-opacity-50 rounded">{contextError.startsWith('AI Error') ? contextError : t('app.error') + ": " + contextError}</div>}

      {isConfigModalOpen && (
        <ImageConfigForm
          isOpen={isConfigModalOpen}
          onClose={() => { setIsConfigModalOpen(false); setError(null); }}
          characters={currentProject.characters}
          stories={currentProject.stories}
          locations={currentProject.locations} // Pass locations
          onGenerate={handleGenerateImage}
          onSuggestField={handleSuggestImageField}
          onPrefillForm={handlePrefillImageForm}
          isLoadingAi={loading}
          aiError={contextError}
        />
      )}
      
      {sortedImages.length === 0 ? (
        <div className="text-center py-10 px-6 bg-gray-800 rounded-lg shadow">
          <IconPhoto className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('sceneScaper.noImagesYet')}</h3>
          <p className="text-gray-400 mb-4">{t('sceneScaper.noImagesYetMessage')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sortedImages.map(imageItem => (
                <ImageDisplay key={imageItem.id} imageItem={imageItem} />
            ))}
        </div>
      )}
    </div>
  );
};

export default SceneScaper;
