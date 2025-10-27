
import { Project, Language, Location } from '../types'; // User type removed
import type { Character, StoryOutputItem, GeneratedImageItem } from '../types'; // For type info in stubs

// Simulate API delay
const apiDelay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));


// --- Project Data Stubs ---
let mockProjectsStore: Project[] = []; 

export const fetchProjectsFromApi = async (): Promise<Project[]> => {
  await apiDelay(700);
  console.log(`API STUB: fetchProjectsFromApi called`);
  return JSON.parse(JSON.stringify(mockProjectsStore));
};

export const createProjectInApi = async (
  projectData: Omit<Project, 'id' | 'characters' | 'stories' | 'images' | 'locations'>
): Promise<Project> => {
  await apiDelay(500);
  console.log(`API STUB: createProjectInApi, data:`, projectData);
  const newProject: Project = {
    id: `proj-${Date.now()}-${Math.random().toString(36).substring(2,7)}`,
    name: projectData.name,
    language: projectData.language,
    overallGenre: projectData.overallGenre,
    targetAudience: projectData.targetAudience,
    overallTone: projectData.overallTone,
    overallStyle: projectData.overallStyle,
    logline: projectData.logline,
    themes: projectData.themes,
    characters: [],
    locations: [], // Added
    stories: [],
    images: [],
  };
  mockProjectsStore.push(newProject);
  return JSON.parse(JSON.stringify(newProject));
};

export const updateProjectInApi = async (projectData: Project): Promise<Project> => {
  await apiDelay(500);
  console.log(`API STUB: updateProjectInApi, projectId: ${projectData.id}`);
  const index = mockProjectsStore.findIndex(p => p.id === projectData.id);
  if (index !== -1) {
    // Ensure locations array exists on the stored project if it's missing from older data structures
    if (!mockProjectsStore[index].locations) {
        mockProjectsStore[index].locations = [];
    }
    mockProjectsStore[index] = {
        ...mockProjectsStore[index], 
        ...JSON.parse(JSON.stringify(projectData)) 
    };
     // Ensure locations is preserved or initialized
    if (!mockProjectsStore[index].locations) {
        mockProjectsStore[index].locations = projectData.locations || [];
    }
    return JSON.parse(JSON.stringify(mockProjectsStore[index]));
  }
  throw new Error('Project not found (mock)');
};

export const deleteProjectInApi = async (projectId: string): Promise<{ success: boolean }> => {
  await apiDelay(400);
  console.log(`API STUB: deleteProjectInApi, projectId: ${projectId}`);
  const initialLength = mockProjectsStore.length;
  mockProjectsStore = mockProjectsStore.filter(p => p.id !== projectId);
  if (mockProjectsStore.length === initialLength && initialLength > 0) { 
    // console.warn('Project not found for deletion (mock)'); // Can be too noisy
  }
  return { success: true };
};

export const importProjectToApi = async (projectDataFromFile: Project): Promise<Project> => {
    await apiDelay(800);
    console.log(`API STUB: importProjectToApi, original projectId: ${projectDataFromFile.id}`);

    const importedProject = JSON.parse(JSON.stringify(projectDataFromFile)); 

    importedProject.id = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    importedProject.language = projectDataFromFile.language || 'en';
    importedProject.overallGenre = projectDataFromFile.overallGenre || undefined;
    importedProject.targetAudience = projectDataFromFile.targetAudience || undefined;
    importedProject.overallTone = projectDataFromFile.overallTone || undefined;
    importedProject.overallStyle = projectDataFromFile.overallStyle || undefined;
    importedProject.logline = projectDataFromFile.logline || '';
    importedProject.themes = projectDataFromFile.themes || '';


    const charIdMap: Record<string, string> = {};
    if (importedProject.characters) {
        importedProject.characters = importedProject.characters.map((char: Character) => {
            const oldCharId = char.id;
            const newCharId = `char-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            charIdMap[oldCharId] = newCharId;
            return { ...char, id: newCharId };
        });
        importedProject.characters.forEach((char: Character) => {
            if (char.backstory?.relationships) {
                char.backstory.relationships = char.backstory.relationships.map(rel => ({
                    ...rel, characterId: charIdMap[rel.characterId] || rel.characterId, 
                }));
            }
        });
    } else {
        importedProject.characters = [];
    }

    const locIdMap: Record<string, string> = {};
    if (importedProject.locations) {
        importedProject.locations = importedProject.locations.map((loc: Location) => {
            const oldLocId = loc.id;
            const newLocId = `loc-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            locIdMap[oldLocId] = newLocId;
            return { ...loc, id: newLocId };
        });
    } else {
        importedProject.locations = [];
    }
    
    if (importedProject.stories) {
        importedProject.stories = importedProject.stories.map((story: StoryOutputItem) => {
            const newStoryId = `story-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            if (story.config?.characters) {
                // Correctly map character IDs (strings) using charIdMap
                story.config.characters = story.config.characters.map(
                    oldCharId => charIdMap[oldCharId] || oldCharId
                );
            }
            if (story.config?.locationIds) { // Update location IDs in story config
                story.config.locationIds = story.config.locationIds.map(locId => locIdMap[locId] || locId);
            }
            if (story.generatedAt && typeof story.generatedAt === 'string') {
                story.generatedAt = new Date(story.generatedAt);
            } else if (!story.generatedAt) {
                story.generatedAt = new Date();
            }
            return { ...story, id: newStoryId };
        });
    } else {
        importedProject.stories = [];
    }

    if (importedProject.images) {
        importedProject.images = importedProject.images.map((image: GeneratedImageItem) => {
            const newImageId = `img-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            if (image.config?.characterIds) {
                image.config.characterIds = image.config.characterIds.map(cid => charIdMap[cid] || cid); 
            }
            if (image.config?.locationId) { // Update location ID in image config
                 image.config.locationId = locIdMap[image.config.locationId] || image.config.locationId;
            }
            if (image.generatedAt && typeof image.generatedAt === 'string') {
                image.generatedAt = new Date(image.generatedAt);
            } else if (!image.generatedAt) {
                image.generatedAt = new Date();
            }
            return { ...image, id: newImageId };
        });
    } else {
        importedProject.images = [];
    }
    
    mockProjectsStore.push(importedProject);
    return JSON.parse(JSON.stringify(importedProject)); 
};


// --- Stubs for Characters, Stories, Images ---
export const saveCharacterToApi = async (projectId: string, characterData: Character): Promise<Character> => {
    await apiDelay(300);
    console.log(`API STUB: saveCharacterToApi for projectId: ${projectId}, charId: ${characterData.id}`);
    return characterData; 
};

// Add Location stubs if needed, though current model updates project directly
export const saveLocationToApi = async (projectId: string, locationData: Location): Promise<Location> => {
    await apiDelay(300);
    console.log(`API STUB: saveLocationToApi for projectId: ${projectId}, locId: ${locationData.id}`);
    return locationData;
}

export const saveStoryToApi = async (projectId: string, storyData: StoryOutputItem): Promise<StoryOutputItem> => {
    await apiDelay(300);
    console.log(`API STUB: saveStoryToApi for projectId: ${projectId}, storyId: ${storyData.id}`);
    return storyData;
};

export const saveImageToApi = async (projectId: string, imageData: GeneratedImageItem): Promise<GeneratedImageItem> => {
    await apiDelay(300);
    console.log(`API STUB: saveImageToApi for projectId: ${projectId}, imageId: ${imageData.id}`);
    return imageData;
};

export const clearMockProjectsStore = () => {
    mockProjectsStore = [];
    console.log('API STUB: Cleared mockProjectsStore');
};
