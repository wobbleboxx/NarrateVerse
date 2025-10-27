
import React, { useState, useContext, useCallback, useRef, useEffect } from 'react';
import { ModuleView, Project, Language } from './types';
import { ProjectContext } from './contexts/ProjectContext';
import PersonaForge from './components/persona-forge/PersonaForge';
import LocationForge from './components/location-forge/LocationForge';
import PlotWeaver from './components/plot-weaver/PlotWeaver';
import SceneScaper from './components/scene-scaper/SceneScaper';
import ProjectSettingsPage from './components/project-settings/ProjectSettingsPage'; 
// EntityExtractionModal import removed
import { IconBookOpen, IconUserCircle, IconPhoto, IconBriefcase, IconPlus, IconDownload, IconUpload, IconCog, IconMapPin, IconSparkles } from './constants';
import Button from './components/ui/Button';
import { exportJsonToFile, importJsonFromFile } from './services/fileUtils';
import { useTranslation } from './hooks/useTranslation';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ModuleView>(ModuleView.ProjectManager);
  const { language: uiLanguage, setLanguage: setUiLanguage, t, loadingTranslations, translationError } = useTranslation();
  
  const projectContextValue = useContext(ProjectContext);
  const { 
    projects, currentProject, createProject, selectProject, setCurrentProjectNull,
    deleteProject, exportProjectById, importProject, updateProject,
    loading: projectLoading, error: projectError, setLoading, setError 
  } = projectContextValue;
  
  const [newProjectName, setNewProjectName] = useState('');
  const projectImportRef = useRef<HTMLInputElement>(null);
  // isEntityExtractionModalOpen state removed

  useEffect(() => {
    if (!currentProject && currentView !== ModuleView.ProjectManager) {
      setCurrentView(ModuleView.ProjectManager);
    } else if (currentProject && currentView === ModuleView.ProjectManager) {
      setCurrentView(ModuleView.ProjectSettings);
    }
  }, [currentProject, projects, currentView]);


  const handleSetLanguage = async (newLang: Language) => {
    setUiLanguage(newLang); 
    if (currentProject && updateProject) { 
        const updatedProjectData = { ...currentProject, language: newLang };
        await updateProject(updatedProjectData);
    }
  };

  const handleCreateProject = async () => {
    if (newProjectName.trim()) { 
      await createProject(newProjectName.trim(), uiLanguage); 
      setNewProjectName('');
      setCurrentView(ModuleView.ProjectSettings); 
    }
  };
  
  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm(t('app.confirmDeleteProject'))) {
        await deleteProject(projectId);
        if(currentProject?.id === projectId) {
            setCurrentView(ModuleView.ProjectManager);
        }
    }
  };

  const handleExportProjectFromManager = (projectId: string) => {
    const projectToExport = exportProjectById(projectId);
    if (projectToExport) {
      exportJsonToFile(projectToExport, `${projectToExport.name.replace(/\s+/g, '_')}_project.json`);
    } else {
      setError(t('projectManager.errorCouldNotFindProjectExport'));
    }
  };

  const handleExportCurrentProject = () => {
    if (!currentProject) {
      setError(t('app.noProjectToExportError'));
      return;
    }
    const projectToExport = exportProjectById(currentProject.id);
    if (projectToExport) {
      exportJsonToFile(projectToExport, `${projectToExport.name.replace(/\s+/g, '_')}_project.json`);
    } else {
      setError(t('projectManager.errorCouldNotFindProjectExport'));
    }
  };

  const handleImportProject = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      try {
        const projectDataFromFile = await importJsonFromFile<Project>(event.target.files[0]);
        
        if (projectDataFromFile && projectDataFromFile.name) {
          const importedProject = await importProject(projectDataFromFile); 
          
          if (importedProject) { 
            if (importedProject.language) {
              setUiLanguage(importedProject.language); 
            }
            setCurrentView(ModuleView.ProjectSettings);
          }
        } else {
          setError(t('projectManager.errorInvalidProjectFile'));
        }
      } catch (e:any) {
        setError(t('projectManager.errorImportingProject', { message: e.message }));
      } finally {
        if(event.target) event.target.value = ''; 
      }
    }
  };

  const handleSelectProject = (projectId: string) => {
    selectProject(projectId); 
    const selectedProj = projects.find(p => p.id === projectId);
    if (selectedProj && selectedProj.language) { 
        setUiLanguage(selectedProj.language); 
    }
    setCurrentView(ModuleView.ProjectSettings); 
  };
  
  const handleGoToProjectManager = useCallback(() => {
    setCurrentProjectNull();
    setCurrentView(ModuleView.ProjectManager);
  }, [setCurrentProjectNull, setCurrentView]);

  if (loadingTranslations) {
    return <div className="flex items-center justify-center h-screen">{t('app.loading')}</div>;
  }
  if (translationError) {
    return <div className="flex items-center justify-center h-screen text-red-500">Error loading translations: {translationError}. Please check console or try refreshing.</div>;
  }

  const renderView = () => {
    if (projectError) {
        return <div className="flex items-center justify-center h-full p-4 text-red-400 bg-red-900 bg-opacity-30 rounded-md">{t('app.error')}: {projectError}</div>;
    }
    if (!currentProject && currentView !== ModuleView.ProjectManager) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-8 bg-gray-800 rounded-lg shadow-xl">
          <IconBriefcase className="w-24 h-24 text-indigo-400 mb-6" />
          <h2 className="text-3xl font-bold text-gray-100 mb-4">{t('app.noProjectSelected')}</h2>
          <p className="text-gray-300 mb-6 text-center max-w-md">
            {t('app.noProjectSelectedMessage')}
          </p>
          <Button
            onClick={() => setCurrentView(ModuleView.ProjectManager)}
            variant="primary"
            leftIcon={<IconBriefcase className="w-5 h-5"/>}
          >
            {t('app.goToProjectManager')}
          </Button>
        </div>
      );
    }

    switch (currentView) {
      case ModuleView.PersonaForge:
        return <PersonaForge />;
      case ModuleView.LocationForge:
        return <LocationForge />;
      case ModuleView.PlotWeaver:
        return <PlotWeaver />;
      case ModuleView.SceneScaper:
        return <SceneScaper />;
      case ModuleView.ProjectSettings: 
        return <ProjectSettingsPage />;
      case ModuleView.ProjectManager:
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full p-8 bg-gray-800 rounded-lg shadow-xl">
            <IconBriefcase className="w-24 h-24 text-indigo-400 mb-6" />
            <h2 className="text-3xl font-bold text-gray-100 mb-4">{t('projectManager.title')}</h2>
            <p className="text-gray-300 mb-8 text-center max-w-md">
              {t('projectManager.description')}
            </p>
            <div className="w-full max-w-lg space-y-6">
              <div className="bg-gray-700 p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold text-gray-100 mb-3">{t('projectManager.createOrImportProject')}</h3>
                <div className="flex space-x-3 mb-3">
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder={t('projectManager.newProjectPlaceholder')}
                    className="flex-grow p-3 bg-gray-800 border border-gray-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-gray-100 placeholder-gray-400"
                  />
                  <Button
                    onClick={handleCreateProject}
                    variant="primary"
                    leftIcon={<IconPlus className="w-5 h-5"/>}
                    isLoading={projectLoading} 
                  > {t('projectManager.createButton')}
                  </Button>
                </div>
                <div>
                    <input type="file" accept=".json" ref={projectImportRef} onChange={handleImportProject} style={{ display: 'none' }} />
                    <Button 
                        onClick={() => projectImportRef.current?.click()} 
                        variant="secondary" 
                        leftIcon={<IconUpload className="w-5 h-5"/>}
                        isLoading={projectLoading}
                        className="w-full"
                    >
                        {t('projectManager.importProjectButton')}
                    </Button>
                </div>
              </div>
              {projects.length === 0 && !projectLoading && (
                <p className="text-gray-400 text-center">{t('projectManager.noProjects')}</p>
              )}
              {projects.length > 0 && (
                <div className="bg-gray-700 p-6 rounded-lg shadow-md">
                  <h3 className="text-xl font-semibold text-gray-100 mb-3">{t('projectManager.selectExistingProject')}</h3>
                  <ul className="space-y-2 max-h-60 overflow-y-auto">
                    {projects.map(project => (
                      <li key={project.id} className="flex justify-between items-center p-3 bg-gray-600 hover:bg-gray-500 rounded-md group">
                        <button
                          onClick={() => handleSelectProject(project.id)}
                          className="flex-grow text-left text-gray-100 focus:outline-none truncate"
                          title={project.name}
                        >
                          {project.name} ({project.language ? project.language.toUpperCase() : 'N/A'})
                        </button>
                        <div className="flex space-x-1">
                            <Button 
                                onClick={(e) => { e.stopPropagation(); handleExportProjectFromManager(project.id); }}
                                variant="ghost"
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 transition-opacity !p-1.5"
                                title={t('projectManager.exportProjectTitle')}
                            >
                                <IconDownload className="w-4 h-4"/>
                            </Button>
                            <Button 
                                onClick={(e) => { e.stopPropagation(); handleDeleteProject(project.id); }}
                                variant="danger" 
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 transition-opacity !p-1.5"
                                title={t('projectManager.deleteProjectTitle')}
                            >
                                X
                            </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  const NavButton: React.FC<{ view: ModuleView; labelKey: string; icon: React.ReactNode, disabled?: boolean }> = ({ view, labelKey, icon, disabled }) => (
    <button
      onClick={() => setCurrentView(view)}
      disabled={disabled || (!currentProject && view !== ModuleView.ProjectManager)}
      className={`flex items-center px-4 py-3 text-sm font-medium rounded-md transition-colors duration-150
                  ${currentView === view ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}
                  ${(disabled || (!currentProject && view !== ModuleView.ProjectManager && view !== ModuleView.ProjectSettings)) ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {icon}
      <span className="ml-3">{t(labelKey)}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-gray-900">
      <aside className="w-64 bg-gray-800 p-4 space-y-2 border-r border-gray-700 flex flex-col">
        <div className="text-2xl font-bold text-indigo-400 flex items-center mb-4">
           {t('app.title')}
        </div>
        
        <Button
          onClick={handleGoToProjectManager}
          variant="secondary"
          className="w-full mb-1 py-3 text-sm"
          leftIcon={<IconBriefcase className="w-5 h-5" />}
        >
          {t('sidebar.projectsDashboard')}
        </Button>

        {/* "Extract from Text" button removed */}
        
        <div className="flex-grow space-y-1 mt-2">
          {currentProject && (
            <div className="mb-2">
              <span className="px-1 text-xs font-semibold text-gray-500 uppercase truncate block" title={currentProject.name}>
                {t('sidebar.currentProject')}: {currentProject.name}
              </span>
              <Button
                onClick={handleExportCurrentProject}
                variant="ghost"
                className="w-full mt-1 py-2 text-xs justify-start px-2"
                leftIcon={<IconDownload className="w-4 h-4" />}
                title={t('sidebar.exportCurrentProject')}
              >
                {t('sidebar.exportCurrentProject')}
              </Button>
            </div>
          )}
          <NavButton view={ModuleView.ProjectSettings} labelKey="sidebar.projectSettings" icon={<IconCog className="w-5 h-5" />} disabled={!currentProject}/>
          <NavButton view={ModuleView.PersonaForge} labelKey="sidebar.personaForge" icon={<IconUserCircle className="w-5 h-5" />} disabled={!currentProject}/>
          <NavButton view={ModuleView.LocationForge} labelKey="sidebar.locationForge" icon={<IconMapPin className="w-5 h-5" />} disabled={!currentProject}/>
          <NavButton view={ModuleView.PlotWeaver} labelKey="sidebar.plotWeaver" icon={<IconBookOpen className="w-5 h-5" />} disabled={!currentProject}/>
          <NavButton view={ModuleView.SceneScaper} labelKey="sidebar.sceneScaper" icon={<IconPhoto className="w-5 h-5" />} disabled={!currentProject}/>
        </div>
        
        <div className="mt-auto border-t border-gray-700 pt-4 space-y-1">
            <span className="px-1 text-xs font-semibold text-gray-500 uppercase">{t('sidebar.language')}</span>
            <div className="flex space-x-2">
                <Button onClick={() => handleSetLanguage('en')} variant={uiLanguage === 'en' ? 'primary' : 'ghost'} size="sm" className="flex-1">EN</Button>
                <Button onClick={() => handleSetLanguage('de')} variant={uiLanguage === 'de' ? 'primary' : 'ghost'} size="sm" className="flex-1">DE</Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">{t('app.copyright')}</p>
            <p className="text-xs text-gray-600 mt-1">{t('app.cloudSyncSimulated')}</p>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-y-auto">
        {renderView()}
      </main>
      {/* EntityExtractionModal rendering removed */}
    </div>
  );
};

export default App;
