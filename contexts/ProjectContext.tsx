
import React, { createContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { Project, Character, StoryOutputItem, GeneratedImageItem, Language, Location, initialCharacterState, initialLocationState } from '../types';
import * as apiService from '../services/apiService'; // Import stubbed API service

interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  loading: boolean;
  error: string | null;
  
  createProject: (name: string, projectLanguage: Language) => Promise<void>; 
  selectProject: (projectId: string) => void;
  setCurrentProjectNull: () => void;
  updateProject: (updatedProject: Project) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>; 
  exportProjectById: (projectId: string) => Project | null; 
  importProject: (projectData: Project) => Promise<Project | null>; 


  addCharacterToCurrentProject: (character: Omit<Character, 'id' | 'visualReferenceUrl' | 'moodBoardUrls'>) => Promise<Character | undefined>;
  updateCharacterInCurrentProject: (character: Character) => Promise<void>;
  updateCharacterFromJson: (characterId: string, characterData: Partial<Character>) => void; 
  deleteCharacterFromCurrentProject: (characterId: string) => Promise<void>;
  getCharacterByIdFromCurrentProject: (characterId: string) => Character | undefined;
  
  exportAllCharacters: () => Character[] | null; 
  importCharacters: (charactersToImport: Character[]) => void; 

  addLocationToCurrentProject: (location: Omit<Location, 'id' | 'mapImageUrl' | 'moodBoardUrls'>) => Promise<Location | undefined>;
  updateLocationInCurrentProject: (location: Location) => Promise<void>;
  updateLocationFromJson: (locationId: string, locationData: Partial<Location>) => void;
  deleteLocationFromCurrentProject: (locationId: string) => Promise<void>;
  getLocationByIdFromCurrentProject: (locationId: string) => Location | undefined;
  exportAllLocations: () => Location[] | null;
  importLocations: (locationsToImport: Location[]) => void;

  addStoryToCurrentProject: (story: Omit<StoryOutputItem, 'id' | 'generatedAt' | 'selectedVariationIndex'>) => Promise<StoryOutputItem | undefined>;
  updateStoryInCurrentProject: (story: StoryOutputItem) => Promise<void>;
  deleteStoryFromCurrentProject: (storyId: string) => Promise<void>; // Added
  exportAllStories: () => StoryOutputItem[] | null; 
  importStories: (storiesToImport: StoryOutputItem[]) => void; 
  
  addImageToCurrentProject: (image: Omit<GeneratedImageItem, 'id' | 'generatedAt'>) => Promise<GeneratedImageItem | undefined>;
  updateImageInCurrentProject: (image: GeneratedImageItem) => Promise<void>;
  exportAllImages: () => GeneratedImageItem[] | null; 
  importImages: (imagesToImport: GeneratedImageItem[]) => void; 

  setLoading: (isLoading: boolean) => void; 
  setError: (error: string | null) => void; 
}

export const ProjectContext = createContext<ProjectContextType>({} as ProjectContextType);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  
  const [loading, setLoading] = useState<boolean>(false); 
  const [error, setError] = useState<string | null>(null); 

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const initialProjects = await apiService.fetchProjectsFromApi(); 
        setProjects(initialProjects);
      } catch (e: any) {
        setError(e.message || "Failed to load initial projects.");
        setProjects([]); 
      } finally {
        setLoading(false);
      }
    };
    apiService.clearMockProjectsStore(); 
    loadInitialData(); 
  }, []);
  

  const createProject = useCallback(async (name: string, projectLanguage: Language) => {
    setLoading(true);
    setError(null);
    try {
      const newProjectData = { 
        name, 
        language: projectLanguage,
        overallGenre: undefined,
        targetAudience: undefined, 
        overallTone: undefined,
        overallStyle: undefined,
        logline: '',
        themes: '',
      };
      const newProject = await apiService.createProjectInApi(newProjectData); 
      setProjects(prev => [...prev, newProject]);
      setCurrentProject(newProject);
    } catch (e: any) {
      setError(e.message || "Failed to create project.");
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setProjects, setCurrentProject]);

  const selectProject = useCallback((projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    setCurrentProject(project || null);
    setError(null);
  }, [projects, setCurrentProject, setError]);

  const setCurrentProjectNull = useCallback(() => {
    setCurrentProject(null);
  }, [setCurrentProject]);
  
  const _updateCurrentProjectData = useCallback(async (updatedProjectData: Project) => {
    try {
      const savedProject = await apiService.updateProjectInApi(updatedProjectData);
      setProjects(prevProjects => prevProjects.map(p => p.id === savedProject.id ? savedProject : p));
      if (currentProject?.id === savedProject.id) {
        setCurrentProject(savedProject);
      }
    } catch (e) {
      console.error("Error in _updateCurrentProjectData:", e);
      throw e;
    }
  }, [currentProject, setProjects, setCurrentProject]);

  const updateProject = useCallback(async (updatedProjectData: Project) => {
    setLoading(true);
    setError(null);
    try {
      await _updateCurrentProjectData(updatedProjectData);
    } catch (e: any) {
      setError(e.message || "Failed to update project.");
    } finally {
      setLoading(false);
    }
  }, [_updateCurrentProjectData, setLoading, setError]);


  const deleteProject = useCallback(async (projectId: string) => {
    setLoading(true);
    setError(null);
    try {
        await apiService.deleteProjectInApi(projectId); 
        setProjects(prevProjects => prevProjects.filter(p => p.id !== projectId));
        if (currentProject?.id === projectId) {
            setCurrentProject(null);
        }
    } catch (e: any) {
        setError(e.message || "Failed to delete project.");
    } finally {
        setLoading(false);
    }
  }, [currentProject, setLoading, setError, setProjects, setCurrentProject]);

  const exportProjectById = useCallback((projectId: string): Project | null => {
    return projects.find(p => p.id === projectId) || null;
  }, [projects]);

  const importProject = useCallback(async (projectDataFromFile: Project): Promise<Project | null> => {
    setLoading(true);
    setError(null);
    try {
        const importedProject = await apiService.importProjectToApi(projectDataFromFile); 
        setProjects(prev => [...prev, importedProject]);
        setCurrentProject(importedProject); 
        return importedProject;
    } catch (e: any) {
        setError(e.message || "Failed to import project.");
        return null;
    } finally {
        setLoading(false);
    }
  }, [setLoading, setError, setProjects, setCurrentProject]);


  // Character methods
  const addCharacterToCurrentProject = useCallback(async (characterData: Omit<Character, 'id' | 'visualReferenceUrl' | 'moodBoardUrls'>): Promise<Character | undefined> => {
    if (!currentProject) {
        setError("No project selected to add character.");
        return undefined;
    }
    setLoading(true); 
    setError(null);
    try {
        const newCharacter: Character = { 
            ...(initialCharacterState as Omit<Character, 'id' | 'visualReferenceUrl' | 'moodBoardUrls'>),
            ...characterData, 
            id: `char-${Date.now()}-${Math.random().toString(36).substring(2,7)}`, 
            visualReferenceUrl: '', 
            moodBoardUrls: [],
        };
        newCharacter.physicalAppearance = { ...initialCharacterState.physicalAppearance, ...(characterData.physicalAppearance || {}) };
        newCharacter.personality = { ...initialCharacterState.personality, ...(characterData.personality || {}) };
        newCharacter.backstory = { ...initialCharacterState.backstory, ...(characterData.backstory || {}) };
        newCharacter.voice = { ...initialCharacterState.voice, ...(characterData.voice || {}) };

        const updatedProjectChars = [...currentProject.characters, newCharacter];
        const projectToSave = { ...currentProject, characters: updatedProjectChars };
        
        await _updateCurrentProjectData(projectToSave); 
        setLoading(false);
        return newCharacter;
    } catch (e: any) {
        setError(e.message || "Failed to add character.");
        setLoading(false);
        return undefined;
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  const updateCharacterInCurrentProject = useCallback(async (updatedCharacter: Character) => {
    if (!currentProject) {
        setError("No project selected to update character.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
        const updatedChars = currentProject.characters.map(c => c.id === updatedCharacter.id ? updatedCharacter : c);
        const projectToSave = { ...currentProject, characters: updatedChars };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
    } catch (e: any) {
        setError(e.message || "Failed to update character.");
        setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);
  
  const updateCharacterFromJson = useCallback((characterId: string, characterData: Partial<Character>) => {
    if (!currentProject) return;
    const characterToUpdate = currentProject.characters.find(c => c.id === characterId);
    if (!characterToUpdate) return;

    const updatedCharacter: Character = {
        ...characterToUpdate,
        ...characterData,
        physicalAppearance: { ...(characterToUpdate.physicalAppearance || {}), ...(characterData.physicalAppearance || {}) },
        personality: { ...(characterToUpdate.personality || {}), ...(characterData.personality || {}) },
        backstory: { ...(characterToUpdate.backstory || {}), ...(characterData.backstory || {}) },
        voice: { ...(characterToUpdate.voice || {}), ...(characterData.voice || {}) },
        id: characterToUpdate.id, 
        visualReferenceUrl: characterData.visualReferenceUrl !== undefined ? characterData.visualReferenceUrl : characterToUpdate.visualReferenceUrl,
        moodBoardUrls: characterData.moodBoardUrls !== undefined ? characterData.moodBoardUrls : characterToUpdate.moodBoardUrls,
    };
    updateCharacterInCurrentProject(updatedCharacter); 
  }, [currentProject, updateCharacterInCurrentProject]);


  const deleteCharacterFromCurrentProject = useCallback(async (characterId: string) => {
    if (!currentProject) {
        setError("No project selected to delete character from.");
        return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const characterExists = currentProject.characters.some(c => c.id === characterId);
      if (!characterExists) {
          console.warn(`[ProjectContext] Attempted to delete character ID ${characterId}, but it was not found.`);
          setError("Character not found for deletion."); 
          setLoading(false); 
          return;
      }

      let updatedChars = currentProject.characters.filter(c => c.id !== characterId);
      
      // Also remove character from story configs and image configs
      const updatedStories = currentProject.stories.map(story => ({
        ...story,
        config: {
          ...story.config,
          characters: story.config.characters?.filter(id => id !== characterId) || []
        }
      }));
      const updatedImages = currentProject.images.map(image => {
        if (image.config.characterIds?.includes(characterId)) {
          return { ...image, config: { ...image.config, characterIds: image.config.characterIds.filter(id => id !== characterId) } };
        }
        return image;
      });
      
      const projectToSave = { ...currentProject, characters: updatedChars, stories: updatedStories, images: updatedImages };
      
      await _updateCurrentProjectData(projectToSave); 
      setLoading(false); 
    } catch (e: any) {
      setError(e.message || "Failed to delete character.");
      setLoading(false); 
    }
  }, [currentProject, _updateCurrentProjectData, setLoading, setError]);
  
  const getCharacterByIdFromCurrentProject = useCallback((characterId: string): Character | undefined => {
    return currentProject?.characters.find(c => c.id === characterId);
  }, [currentProject]);

  const exportAllCharacters = useCallback((): Character[] | null => {
    return currentProject ? currentProject.characters : null;
  }, [currentProject]);

  const importCharacters = useCallback(async (charactersToImport: Character[]) => {
    if (!currentProject) {
        setError("No project selected for character import.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
        const oldIdToNewIdMap: Record<string, string> = {};
        const newCharactersWithNewIds = charactersToImport.map(char => {
            const newId = `char-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            oldIdToNewIdMap[char.id] = newId;
            const fullChar = JSON.parse(JSON.stringify(initialCharacterState));
            const importedCharData = JSON.parse(JSON.stringify(char));
            return {
                ...fullChar, ...importedCharData, id: newId,
                visualReferenceUrl: char.visualReferenceUrl || '', moodBoardUrls: char.moodBoardUrls || [],
                physicalAppearance: { ...fullChar.physicalAppearance, ...(importedCharData.physicalAppearance || {}) },
                personality: { ...fullChar.personality, ...(importedCharData.personality || {}) },
                backstory: { ...fullChar.backstory, ...(importedCharData.backstory || {}) },
                voice: { ...fullChar.voice, ...(importedCharData.voice || {}) },
            };
        });
        const finalCharactersToImport = newCharactersWithNewIds.map(char => {
            if (char.backstory?.relationships) {
                const updatedRelationships = char.backstory.relationships.map(rel => ({
                    ...rel, characterId: oldIdToNewIdMap[rel.characterId] || rel.characterId 
                }));
                return { ...char, backstory: { ...char.backstory, relationships: updatedRelationships } };
            }
            return char;
        });
        const projectToSave = { ...currentProject, characters: [...currentProject.characters, ...finalCharactersToImport] };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
    } catch (e: any) {
        setError(e.message || "Failed to import characters."); setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  // Location methods
  const addLocationToCurrentProject = useCallback(async (locationData: Omit<Location, 'id' | 'mapImageUrl' | 'moodBoardUrls'>): Promise<Location | undefined> => {
    if (!currentProject) { setError("No project selected to add location."); return undefined; }
    setLoading(true); setError(null);
    try {
      const newLocation: Location = {
        ...(initialLocationState as Omit<Location, 'id' | 'mapImageUrl' | 'moodBoardUrls'>),
        ...locationData,
        id: `loc-${Date.now()}-${Math.random().toString(36).substring(2,7)}`,
        mapImageUrl: '',
        moodBoardUrls: [],
      };
      newLocation.sensoryDetails = { ...initialLocationState.sensoryDetails, ...(locationData.sensoryDetails || {}) };
      const updatedProjectLocs = [...currentProject.locations, newLocation];
      const projectToSave = { ...currentProject, locations: updatedProjectLocs };
      await _updateCurrentProjectData(projectToSave);
      setLoading(false);
      return newLocation;
    } catch (e: any) {
      setError(e.message || "Failed to add location."); setLoading(false); return undefined;
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  const updateLocationInCurrentProject = useCallback(async (updatedLocation: Location) => {
    if (!currentProject) { setError("No project selected to update location."); return; }
    setLoading(true); setError(null);
    try {
      const updatedLocs = currentProject.locations.map(l => l.id === updatedLocation.id ? updatedLocation : l);
      const projectToSave = { ...currentProject, locations: updatedLocs };
      await _updateCurrentProjectData(projectToSave);
      setLoading(false);
    } catch (e: any) {
      setError(e.message || "Failed to update location."); setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  const updateLocationFromJson = useCallback((locationId: string, locationData: Partial<Location>) => {
    if (!currentProject) return;
    const locationToUpdate = currentProject.locations.find(l => l.id === locationId);
    if (!locationToUpdate) return;
    const updatedLocation: Location = {
      ...locationToUpdate,
      ...locationData,
      sensoryDetails: { ...(locationToUpdate.sensoryDetails || {}), ...(locationData.sensoryDetails || {}) },
      id: locationToUpdate.id,
      mapImageUrl: locationData.mapImageUrl !== undefined ? locationData.mapImageUrl : locationToUpdate.mapImageUrl,
      moodBoardUrls: locationData.moodBoardUrls !== undefined ? locationData.moodBoardUrls : locationToUpdate.moodBoardUrls,
    };
    updateLocationInCurrentProject(updatedLocation);
  }, [currentProject, updateLocationInCurrentProject]);

  const deleteLocationFromCurrentProject = useCallback(async (locationId: string) => {
    if (!currentProject) { setError("No project selected to delete location from."); return; }
    setLoading(true); setError(null);
    try {
      const locationExists = currentProject.locations.some(l => l.id === locationId);
      if (!locationExists) {
        console.warn(`[ProjectContext] Attempted to delete location ID ${locationId}, but it was not found.`);
        setError("Location not found for deletion."); setLoading(false); return;
      }
      const updatedLocs = currentProject.locations.filter(l => l.id !== locationId);
      const updatedStories = currentProject.stories.map(story => ({
        ...story,
        config: {
          ...story.config,
          locationIds: story.config.locationIds?.filter(id => id !== locationId) || []
        }
      }));
      const updatedImages = currentProject.images.map(image => {
        if (image.config.locationId === locationId) {
          return { ...image, config: { ...image.config, locationId: undefined } };
        }
        return image;
      });

      const projectToSave = { ...currentProject, locations: updatedLocs, stories: updatedStories, images: updatedImages };
      await _updateCurrentProjectData(projectToSave);
      setLoading(false);
    } catch (e: any) {
      setError(e.message || "Failed to delete location."); setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setLoading, setError]);

  const getLocationByIdFromCurrentProject = useCallback((locationId: string): Location | undefined => {
    return currentProject?.locations.find(l => l.id === locationId);
  }, [currentProject]);

  const exportAllLocations = useCallback((): Location[] | null => {
    return currentProject ? currentProject.locations : null;
  }, [currentProject]);

  const importLocations = useCallback(async (locationsToImport: Location[]) => {
    if (!currentProject) { setError("No project selected for location import."); return; }
    setLoading(true); setError(null);
    try {
      const newLocationsWithNewIds = locationsToImport.map(loc => {
        const newId = `loc-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const fullLoc = JSON.parse(JSON.stringify(initialLocationState));
        const importedLocData = JSON.parse(JSON.stringify(loc));
        return {
          ...fullLoc, ...importedLocData, id: newId,
          mapImageUrl: loc.mapImageUrl || '', moodBoardUrls: loc.moodBoardUrls || [],
          sensoryDetails: { ...fullLoc.sensoryDetails, ...(importedLocData.sensoryDetails || {}) },
        };
      });
      const projectToSave = { ...currentProject, locations: [...currentProject.locations, ...newLocationsWithNewIds] };
      await _updateCurrentProjectData(projectToSave);
      setLoading(false);
    } catch (e: any) {
      setError(e.message || "Failed to import locations."); setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);


  // Story methods
  const addStoryToCurrentProject = useCallback(async (storyData: Omit<StoryOutputItem, 'id' | 'generatedAt' | 'selectedVariationIndex'>): Promise<StoryOutputItem | undefined> => {
    if (!currentProject) {
        setError("No project selected to add story.");
        return undefined;
    }
    setLoading(true);
    setError(null);
    try {
        const newStory: StoryOutputItem = { 
            ...storyData, 
            id: `story-${Date.now()}-${Math.random().toString(36).substring(2,7)}`, 
            selectedVariationIndex: 0, 
            generatedAt: new Date() 
        };
        const projectToSave = { ...currentProject, stories: [...currentProject.stories, newStory] };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
        return newStory;
    } catch (e: any) {
        setError(e.message || "Failed to add story.");
        setLoading(false);
        return undefined;
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  const updateStoryInCurrentProject = useCallback(async (updatedStory: StoryOutputItem) => {
     if (!currentProject) {
        setError("No project selected to update story.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
        const projectToSave = { ...currentProject, stories: currentProject.stories.map(s => s.id === updatedStory.id ? updatedStory : s) };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
    } catch (e: any) {
        setError(e.message || "Failed to update story.");
        setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);
  
  const deleteStoryFromCurrentProject = useCallback(async (storyId: string) => {
    if (!currentProject) {
      setError("No project selected to delete story from.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const storyExists = currentProject.stories.some(s => s.id === storyId);
      if (!storyExists) {
        console.warn(`[ProjectContext] Attempted to delete story ID ${storyId}, but it was not found.`);
        setError("Story not found for deletion.");
        setLoading(false);
        return;
      }
      const updatedStories = currentProject.stories.filter(s => s.id !== storyId);
      const projectToSave = { ...currentProject, stories: updatedStories };
      await _updateCurrentProjectData(projectToSave);
      setLoading(false);
    } catch (e: any) {
      setError(e.message || "Failed to delete story.");
      setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setLoading, setError]);

  const exportAllStories = useCallback((): StoryOutputItem[] | null => {
    return currentProject ? currentProject.stories : null;
  }, [currentProject]);

  const importStories = useCallback(async (storiesToImport: StoryOutputItem[]) => {
    if (!currentProject) {
        setError("No project selected for story import.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
        const newStoriesWithNewIds = storiesToImport.map(story => {
            const newStoryId = `story-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
            let updatedStoryConfig = story.config;

            if (story.config?.characters) {
                 updatedStoryConfig = {
                    ...story.config,
                    characters: story.config.characters.map(characterId => // characterId is now string
                        currentProject.characters.find(pChar => pChar.id === characterId || pChar.name === characterId)?.id || characterId
                    )
                 };
            }
            if (story.config?.locationIds) {
                 updatedStoryConfig = {
                    ...updatedStoryConfig,
                    locationIds: story.config.locationIds.map(locId =>
                        currentProject.locations.find(pLoc => pLoc.id === locId || pLoc.name === locId)?.id || locId
                    )
                 };
            }
            
            let selectedIndex = story.selectedVariationIndex;
            if (typeof selectedIndex !== 'number' || selectedIndex < 0 || selectedIndex >= (story.variations?.length || 0)) {
                selectedIndex = 0;
            }


            return {
                ...JSON.parse(JSON.stringify(story)), 
                id: newStoryId,
                config: updatedStoryConfig,
                selectedVariationIndex: selectedIndex,
                generatedAt: story.generatedAt ? new Date(story.generatedAt) : new Date(),
            };
        });

        const projectToSave = { ...currentProject, stories: [...currentProject.stories, ...newStoriesWithNewIds] };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
    } catch (e: any) {
        setError(e.message || "Failed to import stories.");
        setLoading(false); 
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);
  
  // Image methods
  const addImageToCurrentProject = useCallback(async (imageData: Omit<GeneratedImageItem, 'id'| 'generatedAt'>): Promise<GeneratedImageItem | undefined> => {
    if (!currentProject) {
        setError("No project selected to add image.");
        return undefined;
    }
    setLoading(true);
    setError(null);
    try {
        const newImage: GeneratedImageItem = { 
            ...imageData, 
            id: `img-${Date.now()}-${Math.random().toString(36).substring(2,7)}`, 
            generatedAt: new Date() 
        };
        const projectToSave = { ...currentProject, images: [...currentProject.images, newImage] };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
        return newImage;
    } catch (e: any) {
        setError(e.message || "Failed to add image.");
        setLoading(false);
        return undefined;
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  const updateImageInCurrentProject = useCallback(async (updatedImage: GeneratedImageItem) => {
    if(!currentProject) {
        setError("No project selected to update image.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
        const projectToSave = { ...currentProject, images: currentProject.images.map(img => img.id === updatedImage.id ? updatedImage : img) };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
    } catch (e: any) {
        setError(e.message || "Failed to update image.");
        setLoading(false);
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);

  const exportAllImages = useCallback((): GeneratedImageItem[] | null => {
    return currentProject ? currentProject.images : null;
  }, [currentProject]);

  const importImages = useCallback(async (imagesToImport: GeneratedImageItem[]) => {
    if (!currentProject) {
        setError("No project selected for image import.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
        const newImagesWithNewIds = imagesToImport.map(img => {
            const newImageId = `img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
            let updatedConfig = img.config;
            if (img.config?.characterIds) {
                updatedConfig = {
                    ...img.config,
                    characterIds: img.config.characterIds.map(cid => 
                        currentProject.characters.find(pChar => pChar.id === cid || pChar.name === cid)?.id || cid
                    )
                };
            }
            if (img.config?.locationId) {
                 updatedConfig = {
                    ...updatedConfig,
                    locationId: currentProject.locations.find(pLoc => pLoc.id === img.config.locationId || pLoc.name === img.config.locationId)?.id || img.config.locationId
                 }
            }
            return {
                ...JSON.parse(JSON.stringify(img)), 
                id: newImageId,
                config: updatedConfig,
                generatedAt: img.generatedAt ? new Date(img.generatedAt) : new Date(),
            };
        });

        const projectToSave = { ...currentProject, images: [...currentProject.images, ...newImagesWithNewIds] };
        await _updateCurrentProjectData(projectToSave);
        setLoading(false);
    } catch (e: any) {
        setError(e.message || "Failed to import images.");
        setLoading(false); 
    }
  }, [currentProject, _updateCurrentProjectData, setError, setLoading]);


  return (
    <ProjectContext.Provider value={{
      projects,
      currentProject,
      createProject,
      selectProject,
      setCurrentProjectNull,
      updateProject,
      deleteProject,
      exportProjectById,
      importProject,
      addCharacterToCurrentProject,
      updateCharacterInCurrentProject,
      updateCharacterFromJson,
      deleteCharacterFromCurrentProject,
      getCharacterByIdFromCurrentProject,
      exportAllCharacters,
      importCharacters,
      addLocationToCurrentProject,
      updateLocationInCurrentProject,
      updateLocationFromJson,
      deleteLocationFromCurrentProject,
      getLocationByIdFromCurrentProject,
      exportAllLocations,
      importLocations,
      addStoryToCurrentProject,
      updateStoryInCurrentProject,
      deleteStoryFromCurrentProject, 
      exportAllStories,
      importStories,
      addImageToCurrentProject,
      updateImageInCurrentProject,
      exportAllImages,
      importImages,
      loading, 
      error,   
      setLoading,
      setError,
    }}>
      {children}
    </ProjectContext.Provider>
  );
};