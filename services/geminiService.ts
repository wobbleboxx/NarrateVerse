
import { GoogleGenAI, GenerateContentResponse, GenerateContentParameters, GenerateImagesResponse, GenerateImagesParameters } from "@google/genai";
import { GEMINI_API_KEY, GEMINI_TEXT_MODEL, GEMINI_IMAGE_MODEL } from '../constants';
import { Character, StoryConfig, ImageConfig, AiSuggestion, Genre, Tone, StoryLengthScope, ArtStyle, ImageFormat, Language, StoryStyle, TargetAudience, CharacterCategory, Location, LocationType, initialCharacterState, initialLocationState } from '../types';

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// Helper for stubs
const apiDelay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));


const getLanguageName = (langCode: Language): string => {
  if (langCode === 'de') return 'German';
  return 'English';
};

// Enhanced safe JSON parsing
const parseJsonSafely = <T,>(jsonString: string, attemptFix: boolean = true): T | null => {
  let str = jsonString.trim();
  const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
  const match = str.match(fenceRegex);
  if (match && match[2]) {
    str = match[2].trim();
  }
  try {
    return JSON.parse(str) as T;
  } catch (e) {
    console.error("Failed to parse JSON response (initial attempt):", e, "Original string:", jsonString);
    if (attemptFix) {
        try {
            // Attempt to fix common issues like trailing commas, escaped newlines/quotes if not already handled by a robust parser
            let fixedStr = str
                .replace(/\\n/g, "\n") // Unescape newlines
                .replace(/\\"/g, "\"")  // Unescape quotes
                .replace(/,\s*([}\]])/g, '$1'); // Remove trailing commas before closing bracket/brace

            // Check for unquoted array elements (common in simpler AI outputs)
            if (fixedStr.startsWith('[') && fixedStr.endsWith(']') && !fixedStr.includes('"')) {
                const content = fixedStr.substring(1, fixedStr.length -1);
                // Only apply if content seems like a list of unquoted strings
                if (content.length > 0 && content.split(',').every(s => s.trim().length > 0 && !s.includes(':'))) {
                   fixedStr = `[${content.split(',').map(s => `"${s.trim()}"`).join(',')}]`;
                }
            }
            return JSON.parse(fixedStr) as T;
        } catch (finalError) {
            console.error("Failed to parse JSON response even after attempting fix:", finalError, "String for final attempt:", str);
            return null;
        }
    }
    return null;
  }
};

// --- Character AI Functions ---
export const enrichCharacterFromText = async (
  character: Character,
  text: string,
  language: Language
): Promise<Partial<Character> | null> => {
  try {
    const languageName = getLanguageName(language);
    const characterProfileForPrompt = {
      name: character.name,
      aliases: character.aliases,
      age: character.age,
      apparentAge: character.apparentAge,
      gender: character.gender,
      pronouns: character.pronouns,
      species: character.species,
      occupation: character.occupation,
      category: character.category,
      physicalAppearance: character.physicalAppearance,
      personality: {
        coreTraits: character.personality?.coreTraits,
        myersBriggs: character.personality?.myersBriggs,
        enneagram: character.personality?.enneagram,
        motivations: character.personality?.motivations,
        goals: character.personality?.goals,
        fears: character.personality?.fears,
        flaws: character.personality?.flaws,
        strengths: character.personality?.strengths,
        virtues: character.personality?.virtues,
        quirks: character.personality?.quirks,
        moralAlignment: character.personality?.moralAlignment,
      },
      backstory: {
        keyLifeEvents: character.backstory?.keyLifeEvents,
        skills: character.backstory?.skills,
        abilities: character.backstory?.abilities,
        beliefs: character.backstory?.beliefs,
        values: character.backstory?.values,
        secrets: character.backstory?.secrets,
      },
      voice: character.voice,
    };

    const prompt = `
You are an AI assistant helping to enrich a fictional character's profile.
The user has provided a text snippet and an existing character profile.
Your task is to analyze the text snippet and identify any *new information* or *direct updates* to the character's attributes based *only* on the provided text.

IMPORTANT:
- Only return fields for which you found genuinely new or different information in the text snippet compared to the existing profile.
- If a field in the existing profile is empty or significantly different from what the text suggests, include the new information.
- If the text doesn't provide new/different information for a field, DO NOT include that field in your response.
- Pay close attention to the structure of 'physicalAppearance', 'personality', 'backstory', and 'voice' objects. Return them as nested objects if you find updates within them.
- For fields that are arrays (like 'coreTraits', 'skills', 'abilities'), if the text provides new items, return the complete list of new items. If it suggests additions, you may try to merge, but prioritize clarity and what the text directly states.
- All output must be in ${languageName}.

Existing Character Profile (in ${languageName}):
\`\`\`json
${JSON.stringify(characterProfileForPrompt, null, 2)}
\`\`\`

Text Snippet to Analyze (in ${languageName}):
\`\`\`text
${text}
\`\`\`

Based *only* on the Text Snippet, provide a JSON object containing *only* the fields from the profile that have new or updated information.
The JSON response should be structured like a partial Character object, including only the changed fields.
For example, if only 'age' and 'hair' (under 'physicalAppearance') changed, the response would be:
{ "age": NEW_AGE_VALUE, "physicalAppearance": { "hair": "NEW_HAIR_DESCRIPTION" } }
If nothing new or different is found, return an empty JSON object {}.
`;

    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
      }
    };
    
    const response = await ai.models.generateContent(generateContentParams);
    const textResponse = response.text;

    if (!textResponse) {
      console.error("Enrichment failed: No text in AI response for character.");
      return null;
    }
    
    const parsedData = parseJsonSafely<Partial<Character>>(textResponse);
    if (!parsedData) {
      console.error("Enrichment failed: Could not parse AI response for character.");
      return null;
    }
    return parsedData;
  } catch (e) {
    console.error("Error in enrichCharacterFromText:", e);
    return null;
  }
};

export const suggestCharacterDetails = async (
  character: Character,
  detailType: string,
  language: Language
): Promise<AiSuggestion[] | null> => {
  console.log(`STUB: suggestCharacterDetails called for ${character.name}, type: ${detailType}, lang: ${language}`);
  await apiDelay(300);
  // Example: return [{ type: detailType, suggestion: `Suggested ${detailType} for ${character.name}` }];
  return null;
};

export const checkCharacterConsistency = async (
  character: Character,
  language: Language
): Promise<AiSuggestion[] | null> => {
  console.log(`STUB: checkCharacterConsistency called for ${character.name}, lang: ${language}`);
  await apiDelay(300);
  // Example: return [{ type: 'consistency', suggestion: `${character.name} seems consistent.` }];
  return null;
};

export const analyzeCharacterArchetype = async (
  character: Character,
  language: Language
): Promise<AiSuggestion[] | null> => {
  console.log(`STUB: analyzeCharacterArchetype called for ${character.name}, lang: ${language}`);
  await apiDelay(300);
  // Example: return [{ type: 'archetype', suggestion: `${character.name} could be a 'Hero'.` }];
  return null;
};

export const generateCharacterVisual = async (
  character: Character,
  language: Language
): Promise<{ imageUrl?: string; error?: { type?: string; message: string } }> => {
  console.log(`STUB: generateCharacterVisual called for ${character.name}, lang: ${language}`);
  await apiDelay(1000);
  // Simulate a success for testing prompt display
  // return { imageUrl: `https://via.placeholder.com/300/00FF00/000000?Text=${encodeURIComponent(character.name + ' Visual')}` };
  return { error: { message: "Visual generation STUBBED - Not implemented." } };
};

export const getCharacterVisualPrompt = (
  character: Character,
  language: Language
): string => {
  const langName = getLanguageName(language);
  let prompt = `Create a visual representation of the character "${character.name}" in ${langName}.\n`;
  prompt += `Style: concept art, detailed, high quality.\n`;

  if (character.aliases) {
    prompt += `Known aliases: ${character.aliases}.\n`;
  }
  if (character.species) {
    prompt += `Species: ${character.species}.\n`;
  }
  if (character.gender) {
    prompt += `Gender: ${character.gender}.\n`;
  }
   if (character.age) {
    prompt += `Age: ${character.age} years old. `;
  }
  if (character.apparentAge && character.apparentAge !== character.age) {
    prompt += `Appears to be around ${character.apparentAge} years old.\n`;
  } else if (character.age) {
    prompt += "\n";
  }


  if (character.physicalAppearance) {
    prompt += "Physical Appearance:\n";
    if (character.physicalAppearance.hair) {
      prompt += `  - Hair: ${character.physicalAppearance.hair}.\n`;
    }
    if (character.physicalAppearance.eyes) {
      prompt += `  - Eyes: ${character.physicalAppearance.eyes}.\n`;
    }
    if (character.physicalAppearance.build) {
      prompt += `  - Build: ${character.physicalAppearance.build}.\n`;
    }
    if (character.physicalAppearance.height) {
      prompt += `  - Height: ${character.physicalAppearance.height}.\n`;
    }
    if (character.physicalAppearance.distinguishingFeatures) {
      prompt += `  - Distinguishing Features: ${character.physicalAppearance.distinguishingFeatures}.\n`;
    }
    if (character.physicalAppearance.clothingStyle) {
      prompt += `  - Clothing Style: ${character.physicalAppearance.clothingStyle}.\n`;
    }
  }

  if (character.occupation) {
    prompt += `Occupation: ${character.occupation}.\n`;
  }
  
  if (character.category) {
     prompt += `Role: ${character.category}.\n`;
  }

  if (character.personality?.coreTraits && character.personality.coreTraits.length > 0) {
    prompt += `Key Traits: ${character.personality.coreTraits.join(', ')}.\n`;
  }
  
  prompt += `Overall mood: Reflect their personality and role. Focus on a clear, well-defined character portrait.`;

  return prompt;
};

export const suggestSingleCharacterField = async (
  fieldPath: string,
  character: Character,
  fieldLabel: string,
  language: Language,
  projectGenre?: string | Genre,
  projectAudience?: string | TargetAudience,
  projectTone?: string | Tone,
  projectStyle?: string | StoryStyle
): Promise<string | null> => {
  const languageName = getLanguageName(language);
  let specificInstructions = "";
  let exampleFormat = "";
  let outputLengthHint = "a concise suggestion";

  switch (fieldPath) {
    case "name":
      specificInstructions = "Suggest a fitting and unique name for this character.";
      outputLengthHint = "one or two words";
      break;
    case "aliases":
      specificInstructions = "Suggest one or two cool aliases or titles for this character.";
      outputLengthHint = "one or two short phrases";
      break;
    case "occupation":
      specificInstructions = "Suggest a suitable occupation or role for this character within the story's context.";
      outputLengthHint = "a short phrase";
      break;
    case "physicalAppearance.distinguishingFeatures":
      specificInstructions = "Suggest a unique distinguishing feature for their physical appearance.";
      outputLengthHint = "a short descriptive phrase";
      break;
    case "physicalAppearance.clothingStyle":
      specificInstructions = "Describe a characteristic clothing style for this character.";
      outputLengthHint = "a short description";
      break;
    case "personality.coreTraits":
      specificInstructions = "Suggest 2-3 core personality traits. Provide them as a comma-separated list.";
      exampleFormat = "e.g., Brave, Witty, Impulsive";
      outputLengthHint = "a comma-separated list of 2-3 traits";
      break;
    case "personality.motivations":
      specificInstructions = "What is a primary motivation for this character?";
      outputLengthHint = "a short sentence";
      break;
    case "personality.flaws":
      specificInstructions = "Suggest a significant flaw or weakness for this character.";
      outputLengthHint = "a short phrase or sentence";
      break;
    case "backstory.keyLifeEvents":
      specificInstructions = "Describe a single key life event that shaped this character.";
      outputLengthHint = "one or two sentences";
      break;
    case "voice.speechPatterns":
        specificInstructions = "Describe a distinctive speech pattern or way of talking for this character.";
        outputLengthHint = "a short description";
        break;
    case "category":
        const categoryValues = Object.values(CharacterCategory).filter(c => c !== CharacterCategory.Custom).join(', ');
        specificInstructions = `Suggest a suitable character category from these options: ${categoryValues}. Or suggest a new custom category if none fit.`;
        outputLengthHint = "a single category name";
        break;
    default:
      specificInstructions = `Suggest a good value for the field "${fieldLabel}". Consider the character's current details and the project context.`;
  }

  const characterSummaryForContext = {
    name: character.name || "(Not yet named)",
    age: character.age,
    gender: character.gender,
    occupation: character.occupation,
    category: character.category,
    coreTraits: character.personality?.coreTraits?.join(', '),
    keyLifeEvents: character.backstory?.keyLifeEvents,
  };


  const prompt = `
You are an AI creative assistant. Provide a suggestion for a specific field in a character's profile.
The suggestion should be in ${languageName}.
Character's current (partial) details for context:
${JSON.stringify(characterSummaryForContext, null, 2)}

Project Context (if available):
- Genre: ${projectGenre || 'Not specified'}
- Target Audience: ${projectAudience || 'Not specified'}
- Tone: ${projectTone || 'Not specified'}
- Style: ${projectStyle || 'Not specified'}

Field to suggest for: "${fieldLabel}" (technical path: ${fieldPath})
Task: ${specificInstructions}
Desired output format: ${outputLengthHint}. ${exampleFormat ? `Example: ${exampleFormat}.` : ''}
Please provide only the suggested text for the field, without any extra commentary or quotation marks unless they are part of the suggestion itself.
`;

  try {
    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.7 }
    };
    const response: GenerateContentResponse = await ai.models.generateContent(generateContentParams);
    let suggestion = response.text?.trim();
    
    if (suggestion) {
      suggestion = suggestion.replace(/^["']|["']$/g, ''); // Remove leading/trailing quotes
      if (fieldPath === "personality.coreTraits" && suggestion.includes("\n")) { // Handle lists that might come with newlines
          suggestion = suggestion.split("\n").map(s => s.replace(/^- /, '').trim()).filter(s => s).join(", ");
      }
      return suggestion;
    }
    return null;
  } catch (e) {
    console.error(`Error suggesting character field ${fieldPath}:`, e);
    return null;
  }
};


export const prefillNewCharacterFormService = async ( 
  language: Language
): Promise<Partial<Character> | null> => {
  console.log(`STUB: prefillNewCharacterFormService called, lang: ${language}`);
  await apiDelay(500);
  return null;
};


// --- Story AI Functions ---
export const generateStoryService = async (
  config: StoryConfig,
  characters: Character[],
  locations: Location[],
  projectGenre?: string | Genre,
  projectTone?: string | Tone,
  projectStyle?: string | StoryStyle,
  projectAudience?: string | TargetAudience,
  language?: Language,
  previousStoryContext?: { prose: string; previousTitles?: string[] }
): Promise<string[] | null> => {
  const languageName = language ? getLanguageName(language) : 'English';

  let lengthInstruction = "";
  switch (config.lengthScope as StoryLengthScope) {
    case StoryLengthScope.Logline:
      lengthInstruction = "Generate a single, compelling logline (one sentence).";
      break;
    case StoryLengthScope.Synopsis:
      lengthInstruction = "Generate a concise synopsis (1-3 paragraphs).";
      break;
    case StoryLengthScope.ChapterOutline:
      lengthInstruction = "Generate a chapter-by-chapter outline or a detailed beat sheet.";
      break;
    case StoryLengthScope.ShortScene:
      lengthInstruction = "Write a short scene (approx. 200-500 words) with dialogue and action if appropriate.";
      break;
    case StoryLengthScope.ShortStory:
      lengthInstruction = "Write a complete short story (approx. 500-1500 words).";
      break;
    case StoryLengthScope.NovelOpening:
      lengthInstruction = "Write an engaging opening for a novel (approx. 300-700 words).";
      break;
    default: // Custom or unspecified
      lengthInstruction = `Generate a story piece appropriate for the scope: "${config.lengthScope}". Be creative.`;
  }

  let characterDetails = config.characters
    .map(charId => {
      const char = characters.find(c => c.id === charId);
      return char ? `${char.name} (Role: ${char.category || 'N/A'}, Traits: ${char.personality?.coreTraits?.join(', ') || 'N/A'})` : `Character ID: ${charId}`;
    })
    .join('\n  - ');
  if (!characterDetails) characterDetails = "None specified";

  let locationDetails = config.locationIds
    ?.map(locId => {
        const loc = locations.find(l => l.id === locId);
        return loc ? `${loc.name} (Type: ${loc.type || 'N/A'}, Atmosphere: ${loc.atmosphere || 'N/A'})` : `Location ID: ${locId}`;
    })
    .join('\n  - ');
  if (!locationDetails) locationDetails = "None specified";

  let prompt = `
You are a creative writing assistant. Your task is to generate a story segment in ${languageName}.
Please adhere to the following configuration:

Project Context:
- Overall Genre: ${projectGenre || 'Not specified'}
- Target Audience: ${projectAudience || 'Not specified'}
- Overall Tone: ${projectTone || 'Not specified'}
- Overall Writing Style: ${projectStyle || 'Not specified'}

Story Configuration:
- Title (Hint): ${config.title || 'Not specified, be creative'}
- Characters Involved:
  - ${characterDetails}
- Locations Involved:
  - ${locationDetails}
- Specific Genre(s) for this story: ${config.genre?.join(', ') || projectGenre || 'Not specified'}
- Plot Archetype: ${config.plotArchetype || 'Not specified'}
- Key Themes/Tropes: ${config.themes || 'Not specified'}
- Setting Snippet: ${config.settingSnippet || 'Not specified'}
- Conflict Prompts: ${config.conflictPrompts || 'Not specified'}

Output Requirements:
- ${lengthInstruction}
`;

  if (previousStoryContext?.prose) {
    prompt += `
Continuous Mode Context:
This story should follow or build upon the previous story segment.
Previous Story Segment:
---
${previousStoryContext.prose.substring(0, 1000)}${previousStoryContext.prose.length > 1000 ? "..." : ""}
---
`;
    if (previousStoryContext.previousTitles && previousStoryContext.previousTitles.length > 0) {
        prompt += `\nPrevious titles in this continuity (for reference, avoid direct repetition): ${previousStoryContext.previousTitles.join(', ')}\n`;
    }
  }

  prompt += "\nGenerate the story text now:\n";

  try {
    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.75 }
    };
    const response: GenerateContentResponse = await ai.models.generateContent(generateContentParams);
    const storyText = response.text?.trim();

    if (storyText) {
      return [storyText]; // Return as an array with one story variation
    }
    return null;
  } catch (e) {
    console.error("Error in generateStoryService:", e);
    return null;
  }
};

export const suggestSingleStoryField = async (
  fieldPath: string,
  currentFormData: StoryConfig,
  fieldLabel: string,
  language: Language,
  projectAudience?: string | TargetAudience,
  projectTone?: string | Tone,
  projectStyle?: string | StoryStyle
): Promise<string | null> => {
  const languageName = getLanguageName(language);
  let specificInstructions = "";
  let exampleFormat = "";
  let outputLengthHint = "a concise suggestion";

  // Basic context for most suggestions
  let promptContext = `
Story Configuration Context:
- Length/Scope: ${currentFormData.lengthScope || 'Not specified'}
- Current Title (if any): ${currentFormData.title || 'Not specified'}
- Characters (IDs): ${currentFormData.characters?.join(', ') || 'None'}
- Locations (IDs): ${currentFormData.locationIds?.join(', ') || 'None'}
- Plot Archetype (if any): ${currentFormData.plotArchetype || 'Not specified'}
- Themes (if any): ${currentFormData.themes || 'Not specified'}
- Setting Snippet (if any): ${currentFormData.settingSnippet || 'Not specified'}
- Conflict Prompts (if any): ${currentFormData.conflictPrompts || 'Not specified'}

Project Context:
- Target Audience: ${projectAudience || 'Not specified'}
- Tone: ${projectTone || 'Not specified'}
- Style: ${projectStyle || 'Not specified'}
`;

  switch (fieldPath) {
    case 'title':
      specificInstructions = `Suggest one compelling and concise story title.`;
      outputLengthHint = "just the title text";
      // Prompt context is already good for title.
      break;
    case 'plotArchetype':
      specificInstructions = `Suggest a common plot archetype or story structure that would fit the current story details.`;
      exampleFormat = `e.g., Hero's Journey, Rags to Riches, Voyage and Return, Tragedy.`;
      outputLengthHint = "a short phrase or name of an archetype";
      break;
    case 'themes':
      specificInstructions = `Suggest 2-3 key themes or tropes suitable for the story based on its current details. Provide them as a comma-separated list.`;
      exampleFormat = `e.g., Betrayal, Redemption, Man vs. Nature, Coming of Age.`;
      outputLengthHint = "a comma-separated list of 2-3 themes/tropes";
      break;
    case 'settingSnippet':
      specificInstructions = `Provide a brief (1-2 sentences) atmospheric snippet describing the primary setting or world, enhancing any existing snippet or creating a new one if empty.`;
      outputLengthHint = "one to two sentences";
      break;
    case 'conflictPrompts':
      specificInstructions = `Suggest a core conflict or a central problem for the story (1-2 sentences), based on the current details. This should be a prompt for what the conflict could be.`;
      exampleFormat = `e.g., A character must choose between their duty and their desire. An ancient evil awakens.`;
      outputLengthHint = "one to two sentences describing a conflict prompt";
      break;
    default:
      console.log(`STUB: suggestSingleStoryField for ${fieldPath}, lang: ${language}. Not implemented for this fieldPath yet.`);
      await apiDelay(300);
      return null;
  }

  const prompt = `
You are an AI creative assistant. Provide a suggestion for a specific field in a story's configuration.
The suggestion should be in ${languageName}.
${promptContext}

Field to suggest for: "${fieldLabel}" (technical path: ${fieldPath})
Task: ${specificInstructions}
Desired output format: ${outputLengthHint}. ${exampleFormat ? `Example: ${exampleFormat}.` : ''}
Please provide only the suggested text for the field, without any extra commentary or quotation marks unless they are part of the suggestion itself.
`;

  try {
    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.7 }
    };
    const response: GenerateContentResponse = await ai.models.generateContent(generateContentParams);
    let suggestion = response.text?.trim();
    
    if (suggestion) {
      suggestion = suggestion.replace(/^["']|["']$/g, ''); // Remove leading/trailing quotes
      return suggestion;
    }
    return null;
  } catch (e) {
    console.error(`Error suggesting story field ${fieldPath}:`, e);
    return null;
  }
};


export const prefillNewStoryForm = async (
  language: Language,
  projectGenre?: string | Genre,
  projectAudience?: string | TargetAudience,
  projectTone?: string | Tone,
  projectStyle?: string | StoryStyle
): Promise<Partial<StoryConfig> | null> => {
  console.log(`STUB: prefillNewStoryForm, lang: ${language}`);
  await apiDelay(500);
  return null;
};

// --- Image AI Functions ---
export const generateSceneImage = async (
  config: ImageConfig,
  characters: Character[],
  projectAudience?: string | TargetAudience,
  language?: Language,
  locations?: Location[]
): Promise<string | null> => {
  console.log(`STUB: generateSceneImage with config:`, config, `lang: ${language}`, `locations: ${locations?.map(l=>l.name).join(', ')}`);
  await apiDelay(2000);
  return 'https://via.placeholder.com/300/00FF00/000000?Text=SceneImageStub';
};

export const suggestSingleImageField = async (
  fieldPath: string,
  currentFormData: ImageConfig,
  fieldLabel: string,
  language: Language,
  projectGenre?: string | Genre,
  projectAudience?: string | TargetAudience,
  projectTone?: string | Tone,
  projectStyle?: string | StoryStyle
): Promise<string | null> => {
  const languageName = getLanguageName(language);
  let specificInstructions = "";
  let exampleFormat = "";

  switch (fieldPath) {
    case "storyContext":
      specificInstructions = "Provide a concise but evocative scene description or story context suitable for image generation.";
      break;
    case "mood":
      specificInstructions = "Suggest a mood or atmosphere for the image.";
      exampleFormat = "e.g., Mysterious, Joyful, Tense";
      break;
    case "composition":
      specificInstructions = "Suggest a camera composition or framing for the scene.";
      exampleFormat = "e.g., Close-up on face, Wide landscape shot, Over-the-shoulder view";
      break;
    case "negativePrompts":
      specificInstructions = "Suggest some common negative prompts to improve image quality or avoid unwanted elements. Provide as a comma-separated list.";
      exampleFormat = "e.g., blurry, text, watermark, extra limbs";
      break;
    case "colorPalette":
        specificInstructions = "Suggest a color palette or dominant colors for the scene.";
        exampleFormat = "e.g., Warm autumn tones, Monochromatic blue, Vibrant neons";
        break;
    case "characterPose":
        specificInstructions = "Suggest a pose for a character in the scene. Be generic if multiple characters.";
        exampleFormat = "e.g., Standing confidently, Crouched in shadows, Reaching out";
        break;
    case "characterExpression":
        specificInstructions = "Suggest an expression for a character. Be generic if multiple characters.";
        exampleFormat = "e.g., Determined, Surprised, Serene";
        break;
    case "characterAction":
        specificInstructions = "Suggest an action for a character. Be generic if multiple characters.";
        exampleFormat = "e.g., Casting a spell, Examining an object, Running";
        break;
    default:
      specificInstructions = `Suggest a good value for the image configuration field "${fieldLabel}".`;
  }

  const imageConfigSummary = {
    storyContext: currentFormData.storyContext?.substring(0, 100) + (currentFormData.storyContext && currentFormData.storyContext.length > 100 ? "..." : ""),
    artStyle: currentFormData.artStyle,
    mood: currentFormData.mood,
    numCharacters: currentFormData.characterIds?.length || 0,
  };

  const prompt = `
You are an AI creative assistant helping to configure an image generation prompt.
Provide a suggestion for a specific field in the image configuration.
The suggestion should be in ${languageName}.

Current Image Configuration (partial):
${JSON.stringify(imageConfigSummary, null, 2)}

Project Context (if available):
- Genre: ${projectGenre || 'Not specified'}
- Target Audience: ${projectAudience || 'Not specified'}
- Tone: ${projectTone || 'Not specified'}
- Style: ${projectStyle || 'Not specified'}

Field to suggest for: "${fieldLabel}" (technical path: ${fieldPath})
Task: ${specificInstructions}
Desired output format: A concise suggestion. ${exampleFormat ? `Example: ${exampleFormat}.` : ''}
Please provide only the suggested text for the field, without any extra commentary or quotation marks unless they are part of the suggestion itself.
`;

  try {
    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.7 }
    };
    const response: GenerateContentResponse = await ai.models.generateContent(generateContentParams);
    let suggestion = response.text?.trim();
    
    if (suggestion) {
      suggestion = suggestion.replace(/^["']|["']$/g, '');
      return suggestion;
    }
    return null;
  } catch (e) {
    console.error(`Error suggesting image field ${fieldPath}:`, e);
    return null;
  }
};


export const prefillNewImageForm = async (
  language: Language
): Promise<Partial<ImageConfig> | null> => {
  console.log(`STUB: prefillNewImageForm, lang: ${language}`);
  await apiDelay(500);
  return null;
};


// --- Location AI Functions ---

export const enrichLocationFromText = async (
  location: Location,
  text: string,
  language: Language
): Promise<Partial<Location> | null> => {
  try {
    const languageName = getLanguageName(language);
    // Create a slimmed-down version of the location for the prompt, similar to character enrichment
    const locationProfileForPrompt = {
      name: location.name,
      description: location.description,
      type: location.type,
      era: location.era,
      atmosphere: location.atmosphere,
      keyFeatures: location.keyFeatures,
      sensoryDetails: location.sensoryDetails,
      significance: location.significance,
    };

    const prompt = `
You are an AI assistant helping to enrich a fictional location's profile.
The user has provided a text snippet and an existing location profile.
Your task is to analyze the text snippet and identify any *new information* or *direct updates* to the location's attributes based *only* on the provided text.

IMPORTANT:
- Only return fields for which you found genuinely new or different information in the text snippet compared to the existing profile.
- If a field in the existing profile is empty or significantly different from what the text suggests, include the new information.
- If the text doesn't provide new/different information for a field, DO NOT include that field in your response.
- Pay close attention to the structure of 'sensoryDetails' object. Return it as a nested object if you find updates within it (e.g., "sensoryDetails": {"sight": "new sight detail"}).
- For fields that are arrays (like 'keyFeatures'), if the text provides new items, return the complete list of new items.
- All output must be in ${languageName}.

Existing Location Profile (in ${languageName}):
\`\`\`json
${JSON.stringify(locationProfileForPrompt, null, 2)}
\`\`\`

Text Snippet to Analyze (in ${languageName}):
\`\`\`text
${text}
\`\`\`

Based *only* on the Text Snippet, provide a JSON object containing *only* the fields from the profile that have new or updated information.
The JSON response should be structured like a partial Location object, including only the changed fields.
For example, if only 'atmosphere' and 'sight' (under 'sensoryDetails') changed, the response would be:
{ "atmosphere": "NEW_ATMOSPHERE_DESCRIPTION", "sensoryDetails": { "sight": "NEW_SIGHT_DESCRIPTION" } }
If nothing new or different is found, return an empty JSON object {}.
`;

    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
      }
    };
    
    const response = await ai.models.generateContent(generateContentParams);
    const textResponse = response.text;

    if (!textResponse) {
      console.error("Enrichment failed: No text in AI response for location.");
      return null;
    }
    
    const parsedData = parseJsonSafely<Partial<Location>>(textResponse);
    if (!parsedData) {
      console.error("Enrichment failed: Could not parse AI response for location.");
      return null;
    }
    return parsedData;
  } catch (e) {
    console.error("Error in enrichLocationFromText:", e);
    return null;
  }
};

export const generateLocationVisual = async (
  location: Location,
  language: Language
): Promise<{ imageUrl?: string; error?: { message: string } }> => {
  console.log(`STUB: generateLocationVisual for ${location.name}, lang: ${language}`);
  await apiDelay(1000);
  return { error: { message: "Location visual generation STUBBED." } };
};

export const getLocationVisualPrompt = (
  location: Location,
  language: Language
): string => {
  const langName = getLanguageName(language);
  let prompt = `Create a visual representation of the location "${location.name}" in ${langName}.\n`;
  prompt += `Style: concept art, detailed, atmospheric.\n`;
  prompt += `Type: ${location.type}.\n`;
  if (location.description) {
    prompt += `Description: ${location.description}\n`;
  }
  if (location.era) {
    prompt += `Era: ${location.era}.\n`;
  }
  if (location.atmosphere) {
    prompt += `Atmosphere: ${location.atmosphere}.\n`;
  }
  if (location.keyFeatures && location.keyFeatures.length > 0) {
    prompt += `Key Features: ${location.keyFeatures.join(', ')}.\n`;
  }
  if (location.sensoryDetails) {
    prompt += `Sensory Details:\n`;
    if (location.sensoryDetails.sight) prompt += `  - Sight: ${location.sensoryDetails.sight}\n`;
    if (location.sensoryDetails.sound) prompt += `  - Sound: ${location.sensoryDetails.sound}\n`;
    if (location.sensoryDetails.smell) prompt += `  - Smell: ${location.sensoryDetails.smell}\n`;
  }
  prompt += `Focus on creating an evocative and clear depiction of the location.`;
  return prompt;
};

export const suggestSingleLocationField = async (
  fieldPath: string,
  location: Location,
  fieldLabel: string,
  language: Language,
  projectGenre?: string | Genre,
  projectAudience?: string | TargetAudience,
  projectTone?: string | Tone,
  projectStyle?: string | StoryStyle
): Promise<string | null> => {
  const languageName = getLanguageName(language);
  let specificInstructions = "";
  let exampleFormat = "";
  let outputLengthHint = "a concise suggestion";

  switch (fieldPath) {
    case "name":
      specificInstructions = "Suggest a fitting and evocative name for this location.";
      outputLengthHint = "one or two words";
      break;
    case "description":
      specificInstructions = "Provide a brief, atmospheric description for this location (1-2 sentences).";
      outputLengthHint = "one to two sentences";
      break;
    case "type":
      const typeValues = Object.values(LocationType).filter(lt => lt !== LocationType.Custom).join(', ');
      specificInstructions = `Suggest a suitable location type from these options: ${typeValues}. Or suggest a new custom type if none fit.`;
      outputLengthHint = "a single type name";
      break;
    case "atmosphere":
      specificInstructions = "Describe the overall atmosphere or mood of this location.";
      outputLengthHint = "a short descriptive phrase";
      break;
    case "keyFeatures":
      specificInstructions = "Suggest 2-3 key features or landmarks of this location. Provide them as a comma-separated list.";
      exampleFormat = "e.g., Ancient monoliths, Whispering caves, Crystal river";
      outputLengthHint = "a comma-separated list of 2-3 features";
      break;
    case "sensoryDetails.sight":
      specificInstructions = "Describe a key visual detail for what one might see at this location.";
      outputLengthHint = "a short phrase";
      break;
    case "era":
        specificInstructions = "Suggest an era or time period for this location (e.g., Ancient, Medieval, Futuristic, Post-Apocalyptic).";
        outputLengthHint = "a short phrase or single word";
        break;
    case "significance":
        specificInstructions = "Briefly explain the significance or role of this location in a story.";
        outputLengthHint = "one or two sentences";
        break;
    default:
      specificInstructions = `Suggest a good value for the field "${fieldLabel}". Consider the location's current details and the project context.`;
  }

  const locationSummaryForContext = {
    name: location.name || "(Not yet named)",
    type: location.type,
    atmosphere: location.atmosphere,
    description: location.description?.substring(0,100) + (location.description && location.description.length > 100 ? "..." : ""),
  };

  const prompt = `
You are an AI creative assistant. Provide a suggestion for a specific field in a location's profile.
The suggestion should be in ${languageName}.
Location's current (partial) details for context:
${JSON.stringify(locationSummaryForContext, null, 2)}

Project Context (if available):
- Genre: ${projectGenre || 'Not specified'}
- Target Audience: ${projectAudience || 'Not specified'}
- Tone: ${projectTone || 'Not specified'}
- Style: ${projectStyle || 'Not specified'}

Field to suggest for: "${fieldLabel}" (technical path: ${fieldPath})
Task: ${specificInstructions}
Desired output format: ${outputLengthHint}. ${exampleFormat ? `Example: ${exampleFormat}.` : ''}
Please provide only the suggested text for the field, without any extra commentary or quotation marks unless they are part of the suggestion itself.
`;

  try {
    const generateContentParams: GenerateContentParameters = {
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.7 }
    };
    const response: GenerateContentResponse = await ai.models.generateContent(generateContentParams);
    let suggestion = response.text?.trim();
    
    if (suggestion) {
      suggestion = suggestion.replace(/^["']|["']$/g, '');
      if (fieldPath === "keyFeatures" && suggestion.includes("\n")) { // Handle lists that might come with newlines
          suggestion = suggestion.split("\n").map(s => s.replace(/^- /, '').trim()).filter(s => s).join(", ");
      }
      return suggestion;
    }
    return null;
  } catch (e) {
    console.error(`Error suggesting location field ${fieldPath}:`, e);
    return null;
  }
};


export const prefillNewLocationFormService = async ( 
  language: Language
): Promise<Partial<Location> | null> => {
  console.log(`STUB: prefillNewLocationFormService called, lang: ${language}`);
  await apiDelay(500);
  return null;
};
