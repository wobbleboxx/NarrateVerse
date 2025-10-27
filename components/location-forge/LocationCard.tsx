import React, { useRef, useState } from 'react';
import { Location } from '../../types';
import Button from '../ui/Button';
import { IconPencil, IconTrash, IconEye, IconUpload, IconDownload, IconCodeBracket, IconSparkles, IconChevronDown, IconChevronUp, IconCog } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface LocationCardProps {
  location: Location;
  onEdit: () => void;
  onDelete: () => void;
  onGenerateVisual: () => void;
  onExport: () => void;
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isGeneratingVisual: boolean;
  visualGenerationError?: string | null;
  onShowVisualPrompt: () => void;
  onCustomVisualFileSelected: (file: File) => void;
  onOpenEnrichModal: () => void; // Added for enrich modal
}

const LocationCard: React.FC<LocationCardProps> = ({ 
  location, 
  onEdit, 
  onDelete, 
  onGenerateVisual, 
  onExport, 
  onImport,
  isGeneratingVisual,
  visualGenerationError,
  onShowVisualPrompt,
  onCustomVisualFileSelected,
  onOpenEnrichModal // Added
}) => {
  const { t } = useTranslation();
  const importFileRef = useRef<HTMLInputElement>(null);
  const customVisualInputRef = useRef<HTMLInputElement>(null);
  const [isActionsOpen, setIsActionsOpen] = useState(false);

  const handleImportClick = () => {
    importFileRef.current?.click();
  };
  
  const handleUploadVisualClick = () => {
    customVisualInputRef.current?.click();
  };
  
  const locationTypeLabel = location.type ? t(`enums.LocationType.${location.type.replace(/\s/g, '').replace(/\//g, '')}`) : t('locationCard.na');

  return (
    <div className="bg-gray-800 rounded-lg shadow-lg p-5 flex flex-col justify-between hover:shadow-indigo-500/30 transition-shadow duration-300">
      <div>
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-bold text-indigo-400">{location.name}</h3>
          {location.mapImageUrl ? (
            <img src={location.mapImageUrl} alt={`${location.name} ${t('locationCard.referenceAlt', {defaultValue: 'map/visual'})}`} className="w-16 h-16 rounded-md object-cover border border-gray-700" />
          ) : (
            <div className="w-16 h-16 rounded-md bg-gray-700 flex items-center justify-center text-gray-500 text-xs text-center p-1">{t('locationCard.noVisual')}</div>
          )}
        </div>
        <p className="text-sm text-gray-400 mb-1 line-clamp-2"><strong className="text-gray-300">{t('locationCard.description')}:</strong> {location.description || t('locationCard.na')}</p>
        <p className="text-sm text-gray-400 mb-1"><strong className="text-gray-300">{t('locationCard.type')}:</strong> {locationTypeLabel}</p>
        <p className="text-sm text-gray-400 mb-1"><strong className="text-gray-300">{t('locationCard.atmosphere')}:</strong> {location.atmosphere || t('locationCard.na')}</p>
        <p className="text-sm text-gray-400 mb-3 line-clamp-2"><strong className="text-gray-300">{t('locationCard.keyFeatures')}:</strong> {location.keyFeatures?.join(', ') || t('locationCard.na')}</p>

        <div className="mt-3 pt-3 border-t border-gray-700">
          <button
            onClick={() => setIsActionsOpen(!isActionsOpen)}
            className="flex justify-between items-center w-full py-2 px-1 text-sm font-semibold uppercase text-gray-400 hover:text-gray-200 transition-colors"
            aria-expanded={isActionsOpen}
            aria-controls={`${location.id}-actions-tools-section`}
          >
            <span className="flex items-center">
              <IconCog className="w-4 h-4" />
              <span className="ml-2">{t('locationCard.actionsAndTools')}</span>
            </span>
            {isActionsOpen ? <IconChevronUp className="w-4 h-4" /> : <IconChevronDown className="w-4 h-4" />}
          </button>

          {isActionsOpen && (
            <div id={`${location.id}-actions-tools-section`} className="mt-2 space-y-4 pl-2 pr-1 pb-2 border-l border-gray-700 ml-1">
              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('locationCard.manageVisual')}</h4>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/gif, image/webp"
                    ref={customVisualInputRef}
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        onCustomVisualFileSelected(e.target.files[0]);
                      }
                      if (e.target) e.target.value = '';
                    }}
                    aria-labelledby={`${location.id}-upload-visual-button`}
                  />
                  <Button
                    id={`${location.id}-upload-visual-button`}
                    onClick={handleUploadVisualClick}
                    size="sm"
                    variant="ghost"
                    leftIcon={<IconUpload className="w-4 h-4" />}
                    title={t('locationCard.uploadVisualTitle')}
                  >
                    {t('locationCard.uploadVisual')}
                  </Button>
                  {visualGenerationError && (
                    <p className="text-xs text-red-400 mt-1 px-1" role="alert">{visualGenerationError}</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('locationCard.aiAssistance')}</h4>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <Button 
                    onClick={onGenerateVisual} 
                    size="sm" 
                    variant="ghost" 
                    leftIcon={<IconEye className="w-4 h-4" />}
                    isLoading={isGeneratingVisual}
                    title={t('locationCard.generateVisualTitle')}
                  >
                    {t('locationCard.generateVisual')}
                  </Button>
                  <Button 
                    onClick={onShowVisualPrompt} 
                    size="sm" 
                    variant="ghost" 
                    leftIcon={<IconCodeBracket className="w-4 h-4" />}
                    title={t('locationCard.showPromptTitle')}
                  >
                    {t('locationCard.showPrompt')}
                  </Button>
                  <Button
                    onClick={onOpenEnrichModal}
                    size="sm"
                    variant="ghost"
                    leftIcon={<IconSparkles className="w-4 h-4" />}
                    title={t('locationCard.enrichFromTextTitle')}
                  >
                    {t('locationCard.enrichFromTextButton')}
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('locationCard.importExport')}</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input 
                    type="file" 
                    accept=".json" 
                    ref={importFileRef} 
                    onChange={onImport} 
                    style={{ display: 'none' }} 
                    aria-labelledby={`${location.id}-import-button`}
                  />
                  <Button id={`${location.id}-import-button`} onClick={handleImportClick} size="sm" variant="ghost" leftIcon={<IconUpload className="w-4 h-4" />} title={t('characterCard.importJsonTitle', {defaultValue: 'Import JSON'})}>{t('locationCard.importJson')}</Button>
                  <Button onClick={onExport} size="sm" variant="ghost" leftIcon={<IconDownload className="w-4 h-4" />} title={t('characterCard.exportJsonTitle', {defaultValue: 'Export JSON'})}>{t('locationCard.exportJson')}</Button>
                </div>
              </div>
              
              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('locationCard.cardManagement')}</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                    <Button onClick={onEdit} variant="secondary" size="sm" leftIcon={<IconPencil className="w-4 h-4" />}>
                        {t('locationCard.editButton')}
                    </Button>
                    <Button onClick={onDelete} variant="danger" size="sm" leftIcon={<IconTrash className="w-4 h-4" />}>
                        {t('locationCard.deleteButton')}
                    </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LocationCard;