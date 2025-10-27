import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Project, Language, TargetAudience, Tone, StoryStyle, Genre } from '../../types';
import { ProjectContext } from '../../contexts/ProjectContext';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import { useTranslation } from '../../hooks/useTranslation';
import { TARGET_AUDIENCES, TONES, STORY_STYLES, GENRES } from '../../constants';
// SuggestableInput is no longer used directly on this page for these fields.

const ProjectSettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentProject, updateProject, loading, error } = useContext(ProjectContext);
  
  const [formData, setFormData] = useState<Partial<Project>>({});
  const [initialLoad, setInitialLoad] = useState(true);

  const [showCustomGenreInput, setShowCustomGenreInput] = useState(false);
  const [customGenreText, setCustomGenreText] = useState('');

  const [showCustomTargetAudienceInput, setShowCustomTargetAudienceInput] = useState(false);
  const [customTargetAudienceText, setCustomTargetAudienceText] = useState('');

  const [showCustomToneInput, setShowCustomToneInput] = useState(false);
  const [customToneText, setCustomToneText] = useState('');

  const [showCustomStyleInput, setShowCustomStyleInput] = useState(false);
  const [customStyleText, setCustomStyleText] = useState('');


  useEffect(() => {
    if (currentProject && initialLoad) {
      const projectGenre = currentProject.overallGenre;
      const isGenreCustom = typeof projectGenre === 'string' &&
                            projectGenre.trim() !== '' &&
                            !GENRES.includes(projectGenre as Genre);
      
      const projectAudience = currentProject.targetAudience;
      const isAudienceCustom = typeof projectAudience === 'string' &&
                             projectAudience.trim() !== '' &&
                             !TARGET_AUDIENCES.includes(projectAudience as TargetAudience);
      
      const projectTone = currentProject.overallTone;
      const isToneCustom = typeof projectTone === 'string' &&
                         projectTone.trim() !== '' &&
                         !TONES.includes(projectTone as Tone);

      const projectStyle = currentProject.overallStyle;
      const isStyleCustom = typeof projectStyle === 'string' &&
                          projectStyle.trim() !== '' &&
                          !STORY_STYLES.includes(projectStyle as StoryStyle);
      
      setFormData({
        id: currentProject.id,
        name: currentProject.name,
        language: currentProject.language,
        overallGenre: projectGenre,
        targetAudience: projectAudience,
        overallTone: projectTone,
        overallStyle: projectStyle,
        logline: currentProject.logline,
        themes: currentProject.themes,
      });

      setShowCustomGenreInput(isGenreCustom);
      setCustomGenreText(isGenreCustom ? projectGenre || '' : '');

      setShowCustomTargetAudienceInput(isAudienceCustom);
      setCustomTargetAudienceText(isAudienceCustom ? projectAudience || '' : '');

      setShowCustomToneInput(isToneCustom);
      setCustomToneText(isToneCustom ? projectTone || '' : '');

      setShowCustomStyleInput(isStyleCustom);
      setCustomStyleText(isStyleCustom ? projectStyle || '' : '');
      
      setInitialLoad(false);
    } else if (!currentProject) {
      setInitialLoad(true); 
      setFormData({});
      setShowCustomGenreInput(false);
      setCustomGenreText('');
      setShowCustomTargetAudienceInput(false);
      setCustomTargetAudienceText('');
      setShowCustomToneInput(false);
      setCustomToneText('');
      setShowCustomStyleInput(false);
      setCustomStyleText('');
    }
  }, [currentProject, initialLoad]);

  const handleInputChange = useCallback((name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);
  
  const handleTextareaChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  // Genre Handlers
  const handleGenreSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_genre_') {
      setShowCustomGenreInput(true);
      setFormData(prev => ({ ...prev, overallGenre: customGenreText }));
    } else {
      setShowCustomGenreInput(false);
      setFormData(prev => ({ ...prev, overallGenre: selectedValue as Genre }));
    }
  }, [customGenreText]);

  const handleCustomGenreInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomGenreText(newCustomText);
    if (showCustomGenreInput) {
      setFormData(prev => ({ ...prev, overallGenre: newCustomText }));
    }
  }, [showCustomGenreInput]);


  // Target Audience Handlers
  const handleTargetAudienceSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value; 
    if (selectedValue === '_custom_') {
      setShowCustomTargetAudienceInput(true);
      setFormData(prev => ({ ...prev, targetAudience: customTargetAudienceText }));
    } else {
      setShowCustomTargetAudienceInput(false);
      setFormData(prev => ({ ...prev, targetAudience: selectedValue as TargetAudience }));
    }
  }, [customTargetAudienceText]);

  const handleCustomTargetAudienceInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomTargetAudienceText(newCustomText);
    if (showCustomTargetAudienceInput) {
      setFormData(prev => ({ ...prev, targetAudience: newCustomText }));
    }
  }, [showCustomTargetAudienceInput]);

  // Tone Handlers
  const handleToneSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_tone_') {
      setShowCustomToneInput(true);
      setFormData(prev => ({ ...prev, overallTone: customToneText }));
    } else {
      setShowCustomToneInput(false);
      setFormData(prev => ({ ...prev, overallTone: selectedValue as Tone }));
    }
  }, [customToneText]);

  const handleCustomToneInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomToneText(newCustomText);
    if (showCustomToneInput) {
      setFormData(prev => ({ ...prev, overallTone: newCustomText }));
    }
  }, [showCustomToneInput]);

  // Style Handlers
  const handleStyleSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    if (selectedValue === '_custom_style_') {
      setShowCustomStyleInput(true);
      setFormData(prev => ({ ...prev, overallStyle: customStyleText }));
    } else {
      setShowCustomStyleInput(false);
      setFormData(prev => ({ ...prev, overallStyle: selectedValue as StoryStyle }));
    }
  }, [customStyleText]);

  const handleCustomStyleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newCustomText = e.target.value;
    setCustomStyleText(newCustomText);
    if (showCustomStyleInput) {
      setFormData(prev => ({ ...prev, overallStyle: newCustomText }));
    }
  }, [showCustomStyleInput]);


  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentProject && formData.name && formData.language) {
      const projectDataToUpdate: Project = {
        ...currentProject, 
        name: formData.name,
        language: formData.language as Language,
        overallGenre: formData.overallGenre as Genre | string | undefined,
        targetAudience: formData.targetAudience as TargetAudience | string | undefined,
        overallTone: formData.overallTone as Tone | string | undefined,
        overallStyle: formData.overallStyle as StoryStyle | string | undefined,
        logline: formData.logline,
        themes: formData.themes,
      };
      await updateProject(projectDataToUpdate);
    }
  }, [currentProject, formData, updateProject]);

  if (!currentProject) {
    return <div className="text-center p-8 text-xl text-gray-400">{t('app.noProjectSelected')}</div>;
  }
  
  const genreEnumKeys = Object.keys(Genre).filter(k => Genre[k as keyof typeof Genre] !== Genre.Custom) as Array<keyof typeof Genre>;
  const genreSelectOptions = [
    ...genreEnumKeys.map(enumKey => ({
      value: Genre[enumKey],
      label: t(`enums.Genre.${enumKey}`),
    })),
    { value: '_custom_genre_', label: t('projectSettings.customOptionLabel') },
  ];

  const getGenreSelectValue = () => {
    if (showCustomGenreInput) return '_custom_genre_';
    if (formData.overallGenre && genreEnumKeys.map(k => Genre[k]).includes(formData.overallGenre as Genre)) {
        return formData.overallGenre;
    }
    return '';
  };
  
  const targetAudienceEnumKeys = Object.keys(TargetAudience) as Array<keyof typeof TargetAudience>;
  const targetAudienceSelectOptions = [
    ...targetAudienceEnumKeys.map(enumKey => ({
      value: TargetAudience[enumKey],
      label: t(`enums.TargetAudience.${enumKey}`),
    })),
    { value: '_custom_', label: t('projectSettings.customOptionLabel') },
  ];

  const getTargetAudienceSelectValue = () => {
    if (showCustomTargetAudienceInput) return '_custom_';
    if (formData.targetAudience && targetAudienceEnumKeys.map(k => TargetAudience[k]).includes(formData.targetAudience as TargetAudience)) {
      return formData.targetAudience;
    }
    return ''; 
  };

  const toneEnumKeys = Object.keys(Tone) as Array<keyof typeof Tone>;
  const toneSelectOptions = [
    ...toneEnumKeys.map(enumKey => ({
      value: Tone[enumKey],
      label: t(`enums.Tone.${enumKey}`),
    })),
    { value: '_custom_tone_', label: t('projectSettings.customOptionLabel') },
  ];

  const getToneSelectValue = () => {
    if (showCustomToneInput) return '_custom_tone_';
    if (formData.overallTone && toneEnumKeys.map(k => Tone[k]).includes(formData.overallTone as Tone)) {
      return formData.overallTone;
    }
    return '';
  };

  const styleEnumKeys = Object.keys(StoryStyle) as Array<keyof typeof StoryStyle>;
  const styleSelectOptions = [
    ...styleEnumKeys.map(enumKey => ({
      value: StoryStyle[enumKey],
      label: t(`enums.StoryStyle.${enumKey}`), 
    })),
    { value: '_custom_style_', label: t('projectSettings.customOptionLabel') },
  ];
  
  const getStyleSelectValue = () => {
    if (showCustomStyleInput) return '_custom_style_';
    if (formData.overallStyle && styleEnumKeys.map(k => StoryStyle[k]).includes(formData.overallStyle as StoryStyle)) {
      return formData.overallStyle;
    }
    return '';
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-indigo-400 mb-2">{t('projectSettings.title')}</h1>
      <p className="text-gray-400 mb-6">{t('projectSettings.description')}</p>
      
      {error && <div className="mb-4 text-center p-2 text-red-400 bg-red-900 bg-opacity-50 rounded">{t('app.error')}: {error}</div>}

      <form onSubmit={handleSubmit} className="space-y-6 bg-gray-800 p-6 rounded-lg shadow-xl">
        <Input
          label={t('projectSettings.projectNameLabel')}
          name="name"
          value={formData.name || ''}
          onChange={handleTextareaChange} 
          required
          placeholder={t('projectSettings.projectNamePlaceholder')}
        />
        <Select
          label={t('projectSettings.projectLanguageLabel')}
          name="language"
          value={formData.language || 'en'}
          onChange={(e) => handleInputChange('language', e.target.value)}
          options={[
            { value: 'en', label: t('sidebar.english') },
            { value: 'de', label: t('sidebar.german') },
          ]}
          required
        />

        <div>
          <Select
            label={t('projectSettings.overallGenreLabel')}
            name="overallGenreSelect"
            value={getGenreSelectValue()}
            onChange={handleGenreSelectChange}
            options={genreSelectOptions}
            placeholder={t('projectSettings.selectPlaceholder')}
          />
          {showCustomGenreInput && (
            <Input
              label={t('projectSettings.customGenreLabel')}
              name="customGenre"
              value={customGenreText}
              onChange={handleCustomGenreInputChange}
              placeholder={t('projectSettings.customGenrePlaceholder')}
              className="mt-2"
            />
          )}
        </div>
        
        <div>
          <Select
            label={t('projectSettings.targetAudienceLabel')}
            name="targetAudienceSelect"
            value={getTargetAudienceSelectValue()}
            onChange={handleTargetAudienceSelectChange}
            options={targetAudienceSelectOptions}
            placeholder={t('projectSettings.selectPlaceholder')}
          />
          {showCustomTargetAudienceInput && (
            <Input
              label={t('projectSettings.customTargetAudienceLabel')}
              name="customTargetAudience"
              value={customTargetAudienceText}
              onChange={handleCustomTargetAudienceInputChange}
              placeholder={t('projectSettings.customTargetAudiencePlaceholder')}
              className="mt-2"
            />
          )}
        </div>

        <div>
          <Select
            label={t('projectSettings.overallToneLabel')}
            name="overallToneSelect"
            value={getToneSelectValue()}
            onChange={handleToneSelectChange}
            options={toneSelectOptions}
            placeholder={t('projectSettings.selectPlaceholder')}
          />
          {showCustomToneInput && (
            <Input
              label={t('projectSettings.customToneLabel')}
              name="customTone"
              value={customToneText}
              onChange={handleCustomToneInputChange}
              placeholder={t('projectSettings.customTonePlaceholder')}
              className="mt-2"
            />
          )}
        </div>
        
        <div>
          <Select
            label={t('projectSettings.overallStyleLabel')}
            name="overallStyleSelect"
            value={getStyleSelectValue()}
            onChange={handleStyleSelectChange}
            options={styleSelectOptions}
            placeholder={t('projectSettings.selectPlaceholder')}
          />
          {showCustomStyleInput && (
            <Input
              label={t('projectSettings.customStyleLabel')}
              name="customStyle"
              value={customStyleText}
              onChange={handleCustomStyleInputChange}
              placeholder={t('projectSettings.customStylePlaceholder')}
              className="mt-2"
            />
          )}
        </div>

        <Textarea
          label={t('projectSettings.loglineLabel')}
          name="logline"
          value={formData.logline || ''}
          onChange={handleTextareaChange}
          rows={2}
          placeholder={t('projectSettings.loglinePlaceholder')}
        />
        <Textarea
          label={t('projectSettings.themesLabel')}
          name="themes"
          value={formData.themes || ''}
          onChange={handleTextareaChange}
          rows={2}
          placeholder={t('projectSettings.themesPlaceholder')}
        />
        <div className="flex justify-end pt-4 border-t border-gray-700">
          <Button type="submit" isLoading={loading} variant="primary">
            {t('projectSettings.saveButton')}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ProjectSettingsPage;