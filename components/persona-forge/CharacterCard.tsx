
import React, { useRef, useState } from 'react';
import { Character, CharacterCategory } from '../../types';
import Button from '../ui/Button';
import { IconPencil, IconTrash, IconEye, IconUpload, IconDownload, IconCodeBracket, IconSparkles, IconChevronDown, IconChevronUp, IconCog } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface CharacterCardProps {
  character: Character;
  onEdit: () => void;
  onDelete: () => void;
  onGetAiSuggestions: (type: 'visual') => void;
  onExport: () => void;
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isGeneratingVisual: boolean;
  visualGenerationError?: string | null;
  onShowVisualPrompt: () => void;
  onCustomVisualFileSelected: (file: File) => void;
  onOpenEnrichModal: () => void;
}

const CharacterCard: React.FC<CharacterCardProps> = ({ 
  character, 
  onEdit, 
  onDelete, 
  onGetAiSuggestions, 
  onExport, 
  onImport,
  isGeneratingVisual,
  visualGenerationError,
  onShowVisualPrompt,
  onCustomVisualFileSelected,
  onOpenEnrichModal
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
  
  let categoryLabel = t('characterCard.na');
  if (character.category) {
    // Check if the category is one of the predefined enum values
    const isPredefinedEnum = Object.values(CharacterCategory).includes(character.category as CharacterCategory);
    if (isPredefinedEnum && character.category !== CharacterCategory.Custom) {
      categoryLabel = t(`enums.CharacterCategory.${character.category}`);
    } else if (typeof character.category === 'string') { 
      // If it's a string and not a predefined enum (or it is CharacterCategory.Custom but a string was entered), display the string.
      // This covers custom strings entered by the user.
      categoryLabel = character.category;
    } else if (character.category === CharacterCategory.Custom) {
      // If it's explicitly CharacterCategory.Custom and no string was entered, show "Custom"
      categoryLabel = t('enums.CharacterCategory.Custom');
    }
  }


  const ageDisplay = character.age !== undefined && character.age !== null ? character.age : t('characterCard.na');

  return (
    <div className="bg-gray-800 rounded-lg shadow-lg p-5 flex flex-col justify-between hover:shadow-indigo-500/30 transition-shadow duration-300">
      <div>
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-bold text-indigo-400">{character.name}</h3>
          {character.visualReferenceUrl ? (
            <img src={character.visualReferenceUrl} alt={`${character.name} ${t('characterCard.referenceAlt')}`} className="w-16 h-16 rounded-md object-cover border border-gray-700" />
          ) : (
            <div className="w-16 h-16 rounded-md bg-gray-700 flex items-center justify-center text-gray-500 text-xs text-center p-1">{t('characterCard.noVisual')}</div>
          )}
        </div>
        <p className="text-sm text-gray-400 mb-1"><strong className="text-gray-300">{t('characterCard.age')}:</strong> {ageDisplay}</p>
        <p className="text-sm text-gray-400 mb-1"><strong className="text-gray-300">{t('characterCard.occupation')}:</strong> {character.occupation || t('characterCard.na')}</p>
        <p className="text-sm text-gray-400 mb-1 line-clamp-2"><strong className="text-gray-300">{t('characterCard.traits')}:</strong> {character.personality?.coreTraits?.join(', ') || t('characterCard.na')}</p>
        <p className="text-sm text-gray-400 mb-3"><strong className="text-gray-300">{t('characterCard.category')}:</strong> {categoryLabel}</p>

        <div className="mt-3 pt-3 border-t border-gray-700">
            <button
                onClick={() => setIsActionsOpen(!isActionsOpen)}
                className="flex justify-between items-center w-full py-2 px-1 text-sm font-semibold uppercase text-gray-400 hover:text-gray-200 transition-colors"
                aria-expanded={isActionsOpen}
                aria-controls={`${character.id}-actions-tools-section`}
            >
                <span className="flex items-center">
                    <IconCog className="w-4 h-4"/>
                    <span className="ml-2">{t('characterCard.actionsAndTools')}</span>
                </span>
                {isActionsOpen ? <IconChevronUp className="w-4 h-4" /> : <IconChevronDown className="w-4 h-4" />}
            </button>
          {isActionsOpen && (
            <div id={`${character.id}-actions-tools-section`} className="mt-2 space-y-4 pl-2 pr-1 pb-2 border-l border-gray-700 ml-1">
              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('characterCard.manageVisual')}</h4>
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
                            if (e.target) e.target.value = ''; // Reset file input
                        }}
                        aria-labelledby={`${character.id}-upload-visual-button`}
                    />
                    <Button
                        id={`${character.id}-upload-visual-button`} 
                        onClick={handleUploadVisualClick}
                        size="sm" 
                        variant="ghost" 
                        leftIcon={<IconUpload className="w-4 h-4" />}
                        title={t('characterCard.uploadVisualTitle')}
                    >
                        {t('characterCard.uploadVisual')}
                    </Button>
                    {visualGenerationError && (
                        <p className="text-xs text-red-400 mt-1 px-1" role="alert">{visualGenerationError}</p>
                    )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('characterCard.aiAssistance')}</h4>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <Button 
                    onClick={() => onGetAiSuggestions('visual')} 
                    size="sm" 
                    variant="ghost" 
                    leftIcon={<IconEye className="w-4 h-4" />}
                    isLoading={isGeneratingVisual}
                    title={t('characterCard.generateVisualTitle')}
                  >
                    {t('characterCard.generateVisual')}
                  </Button>
                  <Button 
                    onClick={onShowVisualPrompt} 
                    size="sm" 
                    variant="ghost" 
                    leftIcon={<IconCodeBracket className="w-4 h-4" />}
                    title={t('characterCard.showPromptTitle')}
                  >
                    {t('characterCard.showPrompt')}
                  </Button>
                  <Button
                    onClick={onOpenEnrichModal}
                    size="sm"
                    variant="ghost"
                    leftIcon={<IconSparkles className="w-4 h-4" />}
                    title={t('characterCard.enrichFromTextTitle')}
                  >
                    {t('characterCard.enrichFromTextButton')}
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('characterCard.importExport')}</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input 
                    type="file" 
                    accept=".json" 
                    ref={importFileRef} 
                    onChange={onImport} 
                    style={{ display: 'none' }} 
                    aria-labelledby={`${character.id}-import-button`}
                  />
                  <Button id={`${character.id}-import-button`} onClick={handleImportClick} size="sm" variant="ghost" leftIcon={<IconUpload className="w-4 h-4" />} title={t('characterCard.importJsonTitle')}>{t('characterCard.importJson')}</Button>
                  <Button onClick={onExport} size="sm" variant="ghost" leftIcon={<IconDownload className="w-4 h-4" />} title={t('characterCard.exportJsonTitle')}>{t('characterCard.exportJson')}</Button>
                </div>
              </div>
              
              <div>
                <h4 className="text-xs font-semibold uppercase text-gray-500 mb-2">{t('characterCard.cardManagement')}</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                    <Button onClick={onEdit} variant="secondary" size="sm" leftIcon={<IconPencil className="w-4 h-4" />}>
                        {t('characterCard.editButton')}
                    </Button>
                    <Button onClick={onDelete} variant="danger" size="sm" leftIcon={<IconTrash className="w-4 h-4" />}>
                        {t('characterCard.deleteButton')}
                    </Button>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
      {/* Edit and Delete buttons removed from here */}
    </div>
  );
};

export default CharacterCard;