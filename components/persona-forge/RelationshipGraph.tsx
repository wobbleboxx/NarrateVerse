
import React from 'react';
import { Character } from '../../types';
import { IconUsers } from '../../constants';
import { useTranslation } from '../../hooks/useTranslation';

interface RelationshipGraphProps {
  characters: Character[];
}

const RelationshipGraph: React.FC<RelationshipGraphProps> = ({ characters }) => {
  const { t } = useTranslation();

  if (characters.length === 0) {
    return (
      <div className="text-center py-10 px-6 bg-gray-800 rounded-lg shadow">
        <IconUsers className="w-16 h-16 text-gray-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('relationshipGraph.noCharactersMessage')}</h3>
        <p className="text-gray-400">{t('relationshipGraph.noCharactersHint')}</p>
      </div>
    );
  }

  const hasRelationships = characters.some(char => char.backstory?.relationships && char.backstory.relationships.length > 0);

  if (!hasRelationships) {
     return (
      <div className="text-center py-10 px-6 bg-gray-800 rounded-lg shadow">
        <IconUsers className="w-16 h-16 text-gray-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-200 mb-2">{t('relationshipGraph.noRelationshipsDefined')}</h3>
        <p className="text-gray-400">{t('relationshipGraph.noRelationshipsHint')}</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-gray-800 rounded-lg shadow">
      <h2 className="text-2xl font-bold text-indigo-400 mb-6">{t('relationshipGraph.title')}</h2>
      <div className="space-y-6">
        {characters.map(character => {
          const relationships = character.backstory?.relationships || [];
          if (relationships.length === 0) {
            return null; 
          }
          return (
            <div key={character.id} className="p-4 bg-gray-750 rounded-md border border-gray-700">
              <h3 className="text-xl font-semibold text-indigo-300 mb-3">{character.name}</h3>
              {relationships.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 pl-2">
                  {relationships.map((rel, index) => {
                    const relatedCharacter = characters.find(c => c.id === rel.characterId);
                    return (
                      <li key={index} className="text-gray-300">
                        <strong className="text-indigo-400">{rel.type}</strong> {t('relationshipGraph.with')} <strong className="text-gray-100">{relatedCharacter ? relatedCharacter.name : t('characterForm.unknownCharacter')}</strong>
                        {rel.description && <span className="text-gray-400 text-sm italic"> ({rel.description})</span>}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                // This case is now handled by the early return if no relationships at all
                // <p className="text-gray-400 italic">No defined relationships for this character.</p>
                null
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RelationshipGraph;
