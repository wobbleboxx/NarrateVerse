
import React from 'react';
import { GeneratedImageItem } from '../../types';
import { useTranslation } from '../../hooks/useTranslation';

interface ImageDisplayProps {
  imageItem: GeneratedImageItem;
}

const ImageDisplay: React.FC<ImageDisplayProps> = ({ imageItem }) => {
  const { t, language } = useTranslation();
  return (
    <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden group relative">
      <img 
        src={imageItem.imageUrl} 
        alt={imageItem.promptUsed || t('imageDisplay.altText')} 
        className="w-full h-auto object-cover aspect-square transition-transform duration-300 group-hover:scale-105" 
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-3 flex flex-col justify-end">
        <p className="text-xs text-gray-300 line-clamp-2 mb-1">{imageItem.config.storyContext.substring(0,100)}...</p>
        <p className="text-xs text-gray-400"><strong className="text-gray-300">{t('imageDisplay.styleLabel')}:</strong> {t(`enums.ArtStyle.${imageItem.config.artStyle.replace(/-/g, '')}`)}</p>
        <p className="text-xs text-gray-400"><strong className="text-gray-300">{t('imageDisplay.generatedLabel')}:</strong> {new Date(imageItem.generatedAt).toLocaleDateString(language)}</p>
      </div>
    </div>
  );
};

export default ImageDisplay;
