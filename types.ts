export enum ModuleView {
  PersonaForge = 'PersonaForge',
  LocationForge = 'LocationForge', // Added
  PlotWeaver = 'PlotWeaver',
  SceneScaper = 'SceneScaper',
  ProjectSettings = 'ProjectSettings',
  ProjectManager = 'ProjectManager',
}

export type Language = 'en' | 'de';

// --- Enums previously defined later, now moved up ---
export enum CharacterCategory {
  Protagonist = 'Protagonist',
  Antagonist = 'Antagonist',
  SupportingCharacter = 'SupportingCharacter',
  Mentor = 'Mentor',
  LoveInterest = 'LoveInterest',
  SidekickCompanion = 'SidekickCompanion',
  Foil = 'Foil',
  CatalystCharacter = 'CatalystCharacter',
  SymbolicCharacter = 'SymbolicCharacter',
  BackgroundCharacterExtra = 'BackgroundCharacterExtra',
  Custom = 'Custom', // Represents the choice to enter a custom string
}


export enum CharacterRole {
  Protagonist = 'Protagonist',
  Antagonist = 'Antagonist',
  Supporting = 'Supporting',
  LoveInterest = 'Love Interest',
  Mentor = 'Mentor',
  Sidekick = 'Sidekick',
  Foil = 'Foil',
  Other = 'Other',
}

export enum Genre {
  Fantasy = 'Fantasy',
  SciFi = 'Sci-Fi',
  Romance = 'Romance',
  Thriller = 'Thriller',
  Mystery = 'Mystery',
  Horror = 'Horror',
  HistoricalFiction = 'Historical Fiction',
  SliceOfLife = 'Slice of Life',
  Custom = 'Custom',
}

export enum Tone {
  Humorous = 'Humorous',
  Serious = 'Serious',
  Dark = 'Dark',
  Lighthearted = 'Lighthearted',
  Satirical = 'Satirical',
  Whimsical = 'Whimsical',
  Gritty = 'Gritty',
  Hopeful = 'Hopeful',
}

export enum StoryStyle {
  Descriptive = 'Descriptive',
  FastPaced = 'Fast-Paced',
  Poetic = 'Poetic',
  Journalistic = 'Journalistic',
  Epistolary = 'Epistolary',
  StreamOfConsciousness = 'Stream of Consciousness',
}

export enum TargetAudience {
  Children = 'Children',
  MiddleGrade = 'Middle Grade',
  YoungAdult = 'Young Adult',
  NewAdult = 'New Adult',
  Adult = 'Adult',
}

export enum StoryLengthScope {
  Logline = 'Logline',
  Synopsis = 'Synopsis',
  ChapterOutline = 'Chapter Outline',
  ShortScene = 'Short Scene',
  ShortStory = 'Short Story',
  NovelOpening = 'Novel Opening',
}

export enum ArtStyle {
  Photorealistic = 'Photorealistic',
  AnimeManga = 'Anime/Manga',
  ComicBook = 'Comic Book',
  Watercolor = 'Watercolor',
  OilPainting = 'Oil Painting',
  PixelArt = 'Pixel Art',
  ThreeDRender = '3D Render',
  CharcoalSketch = 'Charcoal Sketch',
  ConceptArt = 'Concept Art',
}

export enum ImageFormat {
  Square_1_1 = '1:1 (Square)',
  Landscape_16_9 = '16:9 (Landscape)',
  Portrait_9_16 = '9:16 (Portrait)',
  BookCover_2_3 = '2:3 (Book Cover)',
}

// --- Location Forge Types ---
export enum LocationType {
  Planet = 'Planet',
  Continent = 'Continent',
  Region = 'Region',
  City = 'City',
  TownVillage = 'Town/Village',
  Building = 'Building',
  Room = 'Room',
  NaturalLandmark = 'Natural Landmark', // e.g., Mountain, Forest, River
  ManMadeLandmark = 'Man-Made Landmark', // e.g., Castle, Ruin, Space Station
  RealmDimension = 'Realm/Dimension',
  Custom = 'Custom',
}

export interface Location {
  id: string;
  name: string;
  description: string;
  type: LocationType | string; // Allow custom string
  era?: string; // e.g., Ancient, Medieval, Modern, Futuristic
  atmosphere?: string; // e.g., Bustling, Desolate, Mystical, Oppressive
  keyFeatures?: string[]; // Comma-separated or array of strings
  sensoryDetails?: {
    sight?: string;
    sound?: string;
    smell?: string;
    touch?: string;
  };
  significance?: string; // Importance to the story/characters
  mapImageUrl?: string; // For AI generated or uploaded map/visual
  moodBoardUrls?: string[];
}

export const initialLocationState: Omit<Location, 'id' | 'mapImageUrl' | 'moodBoardUrls'> = {
  name: '',
  description: '',
  type: LocationType.Region, // Default type
  era: '',
  atmosphere: '',
  keyFeatures: [],
  sensoryDetails: { sight: '', sound: '', smell: '', touch: '' },
  significance: '',
};


export interface Project {
  id: string;
  name: string;
  language: Language; 
  overallGenre?: Genre | string;
  targetAudience?: TargetAudience | string;
  overallTone?: Tone | string;
  overallStyle?: StoryStyle | string;
  logline?: string;
  themes?: string;
  characters: Character[];
  locations: Location[]; // Added
  stories: StoryOutputItem[];
  images: GeneratedImageItem[];
}

// --- Persona Forge Types ---
export interface Character {
  id:string;
  name: string;
  aliases?: string;
  age?: number;
  apparentAge?: number;
  gender?: string;
  pronouns?: string;
  species?: string;
  occupation?: string;
  physicalAppearance?: {
    hair?: string;
    eyes?: string;
    build?: string;
    height?: string;
    distinguishingFeatures?: string;
    clothingStyle?: string;
  };
  visualReferenceUrl?: string;
  moodBoardUrls?: string[];
  personality?: {
    coreTraits?: string[];
    myersBriggs?: string;
    enneagram?: string;
    motivations?: string;
    goals?: string;
    fears?: string;
    flaws?: string;
    strengths?: string;
    virtues?: string;
    quirks?: string;
    moralAlignment?: string;
  };
  backstory?: {
    keyLifeEvents?: string;
    relationships?: CharacterRelationship[];
    skills?: string[];
    abilities?: string[];
    beliefs?: string;
    values?: string;
    secrets?: string;
  };
  voice?: {
    speechPatterns?: string;
    commonPhrases?: string;
  };
  category?: CharacterCategory | string; // Can be an enum value or a custom string
}

export const initialCharacterState: Omit<Character, 'id' | 'visualReferenceUrl' | 'moodBoardUrls'> = {
  name: '',
  aliases: '',
  age: undefined,
  apparentAge: undefined,
  gender: '',
  pronouns: '',
  species: '',
  occupation: '',
  physicalAppearance: { hair: '', eyes: '', build: '', height: '', distinguishingFeatures: '', clothingStyle: '' },
  personality: { coreTraits: [], myersBriggs: '', enneagram: '', motivations: '', goals: '', fears: '', flaws: '', strengths: '', virtues: '', quirks: '', moralAlignment: '' },
  backstory: { keyLifeEvents: '', relationships: [], skills: [], abilities: [], beliefs: '', values: '', secrets: '' },
  voice: { speechPatterns: '', commonPhrases: '' },
  category: CharacterCategory.SupportingCharacter, // Updated default
};


export interface CharacterRelationship {
  characterId: string;
  type: string;
  description?: string;
}


// --- Plot Weaver Types ---
export interface StoryConfig {
  title?: string;
  characters: string[]; // Character IDs
  locationIds?: string[];
  genre: string[];
  plotArchetype?: string;
  lengthScope: string;
  themes?: string;
  settingSnippet?: string;
  conflictPrompts?: string;
}

export interface StoryOutputItem {
  id: string;
  config: StoryConfig;
  title: string;
  variations: string[];
  selectedVariationIndex: number; 
  generatedAt: Date;
}

// --- SceneScaper Types ---
export interface ImageConfig {
  storyContext: string;
  characterIds?: string[];
  locationId?: string; // Optional: A single primary location for the scene
  characterPose?: string;
  characterExpression?: string;
  characterAction?: string;
  artStyle: string;
  mood?: string;
  composition?: string;
  formatAspectRatio: string;
  negativePrompts?: string;
  colorPalette?: string;
}

export interface GeneratedImageItem {
  id: string;
  config: ImageConfig;
  promptUsed: string;
  imageUrl: string;
  variations?: string[];
  generatedAt: Date;
}

// General AI interaction types
export interface AiSuggestion {
  type: string;
  suggestion: string;
}