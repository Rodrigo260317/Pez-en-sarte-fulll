import { useState, useEffect } from 'react'
import {
  LogOut,
  BookOpen,
  Briefcase,
  Code,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  Award,
  ArrowRight,
  Mail,
  Phone,
  Check,
  Loader2,
  User,
  Palette,
  Grid,
  ExternalLink,
  ChevronRight
} from 'lucide-react'
import { api } from './api'
import type { UserContext, Skill, CvData, CvSettings, Task, MatchResult, EducationItem, ExperienceItem, ProjectItem, PersonalInfo } from './api'

function App() {
  // Global States
  const [user, setUser] = useState<UserContext | null>(null)
  const [view, setView] = useState<'login' | 'onboarding' | 'dashboard'>('login')
  const [appLoading, setAppLoading] = useState<boolean>(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Login States
  const [loginEmail, setLoginEmail] = useState<string>('')
  const [loginLoading, setLoginLoading] = useState<boolean>(false)

  // Onboarding States
  const [selectedMajors, setSelectedMajors] = useState<string[]>(['Ingeniería de Sistemas'])
  const [skillsSearch, setSkillsSearch] = useState<string>('')
  const [skillsResults, setSkillsResults] = useState<Skill[]>([])
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>([])
  const [searchLoading, setSearchLoading] = useState<boolean>(false)

  // Dashboard Data States
  const [cvData, setCvData] = useState<CvData | null>(null)
  const [cvSettings, setCvSettings] = useState<CvSettings>({
    themeColor: '#6366f1',
    fontFamily: 'font-sans',
    spacing: 'space-y-5'
  })
  const [task, setTask] = useState<Task | null>(null)
  
  // AI Match States
  const [matchLoading, setMatchLoading] = useState<boolean>(false)
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null)

  // CV Live Form States
  const [personalForm, setPersonalForm] = useState<PersonalInfo>({
    name: '',
    email: '',
    phone: '',
    linkedin: '',
    github: '',
    summary: ''
  })
  const [educationList, setEducationList] = useState<EducationItem[]>([])
  const [experienceList, setExperienceList] = useState<ExperienceItem[]>([])
  const [projectsList, setProjectsList] = useState<ProjectItem[]>([])

  // Modal / Add Form Item States
  const [activeTab, setActiveTab] = useState<'personal' | 'education' | 'experience' | 'projects' | 'settings'>('personal')
  
  // Temporal inputs for adding list items
  const [tempEdu, setTempEdu] = useState<EducationItem>({ school: '', degree: '', startYear: '', endYear: '' })
  const [tempExp, setTempExp] = useState<ExperienceItem>({ company: '', role: '', description: '', startDate: '', endDate: '' })
  const [tempProj, setTempProj] = useState<ProjectItem>({ title: '', description: '', link: '' })

  // Initialize Session
  useEffect(() => {
    const initialize = async () => {
      try {
        if (api.isLoggedIn()) {
          const currentUser = api.getCurrentUser()
          if (currentUser) {
            setUser(currentUser)
            // Verify context with backend
            const context = await api.getUserContext()
            if (context.user_id) {
              // Load user info
              await loadDashboardData()
              setView('dashboard')
            } else {
              handleLogout()
            }
          }
        }
      } catch (err) {
        console.error('Session restoration failed:', err)
        handleLogout()
      } finally {
        setAppLoading(false)
      }
    }
    initialize()
  }, [])

  // Auto-search skills during onboarding
  useEffect(() => {
    if (view !== 'onboarding') return
    const delayDebounce = setTimeout(() => {
      searchSkills(skillsSearch)
    }, 300)
    return () => clearTimeout(delayDebounce)
  }, [skillsSearch, view])

  const showToast = (message: string, isError: boolean = false) => {
    if (isError) {
      setErrorMsg(message)
      setTimeout(() => setErrorMsg(null), 5000)
    } else {
      setSuccessMsg(message)
      setTimeout(() => setSuccessMsg(null), 4000)
    }
  }

  // Load dashboard data
  const loadDashboardData = async () => {
    try {
      const data = await api.getCvData()
      setCvData(data)
      if (data.personal_info) {
        setPersonalForm({
          name: data.personal_info.name || '',
          email: data.personal_info.email || '',
          phone: data.personal_info.phone || '',
          linkedin: data.personal_info.linkedin || '',
          github: data.personal_info.github || '',
          summary: data.personal_info.summary || ''
        })
      }
      setEducationList(data.education || [])
      setExperienceList(data.experience || [])
      setProjectsList(data.projects || [])

      // Load Settings
      const settings = await api.getCvSettings()
      setCvSettings({
        themeColor: settings.themeColor || '#6366f1',
        fontFamily: settings.fontFamily || 'font-sans',
        spacing: settings.spacing || 'space-y-5'
      })

      // Load Task
      const activeTask = await api.getDemoTask()
      setTask(activeTask)
    } catch (err: any) {
      showToast('Error cargando información: ' + err.message, true)
    }
  }

  // Handle SSO Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginEmail.trim()) {
      showToast('Por favor introduce tu correo institucional.', true)
      return
    }
    const cleanEmail = loginEmail.trim().toLowerCase()
    if (!cleanEmail.endsWith('@utp.edu.pe')) {
      showToast('Debes utilizar un correo institucional de la UTP (@utp.edu.pe).', true)
      return
    }

    setLoginLoading(true)
    try {
      const data = await api.loginWithSso(cleanEmail)
      setUser(data.user)
      showToast(`¡Bienvenido de vuelta, ${data.user.fullName}!`)

      // If user has zero skills configured, prompt onboarding survey
      const cv = await api.getCvData()
      if (!cv.skills || cv.skills.length === 0) {
        // Prepare onboarding data
        setSelectedMajors(data.user.majors || ['Ingeniería de Sistemas'])
        setView('onboarding')
      } else {
        await loadDashboardData()
        setView('dashboard')
      }
    } catch (err: any) {
      showToast('Error al iniciar sesión: ' + err.message, true)
    } finally {
      setLoginLoading(false)
    }
  }

  // Handle Logout
  const handleLogout = () => {
    api.logout()
    setUser(null)
    setCvData(null)
    setMatchResult(null)
    setView('login')
  }

  // Search Skills from Backend
  const searchSkills = async (query: string) => {
    setSearchLoading(true)
    try {
      const results = await api.searchSkills(query)
      // Filter out already selected skills
      const filtered = results.filter(
        (r) => !selectedSkills.some((s) => s.id === r.id)
      )
      setSkillsResults(filtered)
    } catch (err: any) {
      console.error(err)
    } finally {
      setSearchLoading(false)
    }
  }

  // Add/Remove skill from onboarding list
  const addSkill = (skill: Skill) => {
    setSelectedSkills([...selectedSkills, skill])
    setSkillsResults(skillsResults.filter((s) => s.id !== skill.id))
  }

  const removeSkill = (skill: Skill) => {
    setSelectedSkills(selectedSkills.filter((s) => s.id !== skill.id))
    setSkillsResults([...skillsResults, skill])
  }

  // Submit Onboarding Survey
  const handleOnboardingSubmit = async () => {
    if (selectedSkills.length === 0) {
      showToast('Por favor selecciona al menos 1 habilidad técnica para continuar.', true)
      return
    }
    setAppLoading(true)
    try {
      const skillIds = selectedSkills.map((s) => s.id)
      await api.saveOnboarding(selectedMajors, skillIds)
      showToast('¡Encuesta de onboarding completada con éxito!')
      await loadDashboardData()
      setView('dashboard')
    } catch (err: any) {
      showToast('Error guardando perfil: ' + err.message, true)
    } finally {
      setAppLoading(false)
    }
  };

  // Update Personal Info
  const savePersonalInfo = async () => {
    try {
      await api.updateCvSection('personal', personalForm)
      showToast('Información personal guardada.')
      const data = await api.getCvData()
      setCvData(data)
    } catch (err: any) {
      showToast('Error guardando información personal: ' + err.message, true)
    }
  }

  // Add Education
  const addEducation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tempEdu.school || !tempEdu.degree || !tempEdu.startYear) {
      showToast('Por favor completa todos los campos requeridos de educación.', true)
      return
    }
    const updated = [...educationList, tempEdu]
    try {
      await api.updateCvSection('education', updated)
      setEducationList(updated)
      setTempEdu({ school: '', degree: '', startYear: '', endYear: '' })
      showToast('Educación agregada.')
    } catch (err: any) {
      showToast('Error agregando educación: ' + err.message, true)
    }
  }

  // Remove Education
  const removeEducation = async (index: number) => {
    const updated = educationList.filter((_, i) => i !== index)
    try {
      await api.updateCvSection('education', updated)
      setEducationList(updated)
      showToast('Educación eliminada.')
    } catch (err: any) {
      showToast('Error eliminando educación: ' + err.message, true)
    }
  }

  // Add Experience
  const addExperience = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tempExp.company || !tempExp.role || !tempExp.startDate) {
      showToast('Por favor completa los campos principales de experiencia.', true)
      return
    }
    const updated = [...experienceList, tempExp]
    try {
      await api.updateCvSection('experience', updated)
      setExperienceList(updated)
      setTempExp({ company: '', role: '', description: '', startDate: '', endDate: '' })
      showToast('Experiencia agregada.')
    } catch (err: any) {
      showToast('Error agregando experiencia: ' + err.message, true)
    }
  }

  // Remove Experience
  const removeExperience = async (index: number) => {
    const updated = experienceList.filter((_, i) => i !== index)
    try {
      await api.updateCvSection('experience', updated)
      setExperienceList(updated)
      showToast('Experiencia eliminada.')
    } catch (err: any) {
      showToast('Error eliminando experiencia: ' + err.message, true)
    }
  }

  // Add Project
  const addProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tempProj.title || !tempProj.description) {
      showToast('Por favor ingresa título y descripción para el proyecto.', true)
      return
    }
    const updated = [...projectsList, tempProj]
    try {
      await api.updateCvSection('projects', updated)
      setProjectsList(updated)
      setTempProj({ title: '', description: '', link: '' })
      showToast('Proyecto agregado.')
    } catch (err: any) {
      showToast('Error agregando proyecto: ' + err.message, true)
    }
  }

  // Remove Project
  const removeProject = async (index: number) => {
    const updated = projectsList.filter((_, i) => i !== index)
    try {
      await api.updateCvSection('projects', updated)
      setProjectsList(updated)
      showToast('Proyecto eliminado.')
    } catch (err: any) {
      showToast('Error eliminando proyecto: ' + err.message, true)
    }
  }

  // Update Settings
  const saveSettings = async (newSettings: Partial<CvSettings>) => {
    const merged = { ...cvSettings, ...newSettings }
    setCvSettings(merged)
    try {
      await api.updateCvSettings(newSettings)
    } catch (err: any) {
      showToast('Error guardando configuraciones de estilo: ' + err.message, true)
    }
  }

  // Run Gemini Affinity Match
  const runAiMatch = async () => {
    if (!task) return
    setMatchLoading(true)
    setMatchResult(null)
    try {
      const result = await api.analyzeMatch(task.task_id)
      setMatchResult(result)
      showToast('¡Análisis de afinidad con IA completado exitosamente!')
    } catch (err: any) {
      showToast('Error en análisis de IA: ' + err.message, true)
    } finally {
      setMatchLoading(false)
    }
  }

  // Toggle Majors Selection in onboarding
  const toggleMajor = (major: string) => {
    if (selectedMajors.includes(major)) {
      if (selectedMajors.length > 1) {
        setSelectedMajors(selectedMajors.filter((m) => m !== major))
      }
    } else {
      setSelectedMajors([...selectedMajors, major])
    }
  }

  // Determine score gauge colors
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981' // Success (green)
    if (score >= 60) return '#f59e0b' // Warning (yellow)
    return '#ef4444' // Danger (red)
  }

  // Handle Font Styles in Preview panel
  const getFontFamilyClass = (fontKey: string) => {
    if (fontKey === 'font-serif') return 'font-serif tracking-normal'
    if (fontKey === 'font-mono') return 'font-mono tracking-tight text-sm'
    return 'font-sans tracking-wide'
  }

  // Handle spacing styles in preview
  const getSpacingClass = (spaceKey: string) => {
    if (spaceKey === 'space-y-4') return 'gap-4'
    if (spaceKey === 'space-y-6') return 'gap-6'
    return 'gap-5'
  }

  if (appLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center bg-slate-900 text-white min-h-screen">
        <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
        <p className="text-slate-400 animate-pulse font-medium">Cargando ecosistema de Impulsa Job...</p>
      </div>
    )
  }

  return (
    <div className="relative flex-1 flex flex-col min-h-screen">
      {/* Background Mesh */}
      <div className="bg-mesh" />

      {/* Global Toast Notifications */}
      {errorMsg && (
        <div className="fixed top-5 right-5 z-50 animate-fade-up bg-red-950 border border-red-500/30 text-red-200 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-xl">
          <div className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
          <span className="text-sm font-medium">{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="fixed top-5 right-5 z-50 animate-fade-up bg-emerald-950 border border-emerald-500/30 text-emerald-200 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-xl">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-sm font-medium">{successMsg}</span>
        </div>
      )}

      {/* -------------------------------------------------------------
         1. LOGIN VIEW
         ------------------------------------------------------------- */}
      {view === 'login' && (
        <div className="flex-grow flex flex-col justify-center items-center px-4 py-16">
          <div className="glass-panel w-full max-w-lg p-8 sm:p-10 text-center relative overflow-hidden bg-slate-900/40">
            {/* Glowing spot */}
            <div className="absolute -top-12 -left-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />

            <div className="flex justify-center mb-6">
              <div className="p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400 shadow-inner">
                <Sparkles className="w-10 h-10 animate-pulse" />
              </div>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-2 bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-300 bg-clip-text text-transparent">
              Impulsa Job
            </h1>
            <p className="text-slate-400 text-base max-w-md mx-auto mb-8 leading-relaxed">
              Analiza tu perfil técnico de ingeniería de forma instantánea mediante Inteligencia Artificial y conéctate con proyectos freelance.
            </p>

            <form onSubmit={handleLogin} className="space-y-5 text-left">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Correo Institucional UTP
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Mail className="w-5 h-5" />
                  </span>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="ejemplo@utp.edu.pe"
                    className="w-full pl-10 pr-4 py-3 bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-base"
                    required
                  />
                </div>
                <span className="block text-[11px] text-slate-500 mt-2 ml-1">
                  Acceso exclusivo para miembros activos con cuenta institucional @utp.edu.pe
                </span>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full gradient-btn py-3.5 px-6 rounded-xl font-bold flex justify-center items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Verificando Credenciales...</span>
                  </>
                ) : (
                  <>
                    <span>Ingresar con SSO UTP</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-800/60 flex justify-center gap-6 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Seguro (JWT)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Gemini AI 2.5
              </span>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
         2. ONBOARDING VIEW
         ------------------------------------------------------------- */}
      {view === 'onboarding' && (
        <div className="flex-grow flex flex-col justify-center items-center px-4 py-16">
          <div className="glass-panel w-full max-w-2xl p-8 sm:p-10 bg-slate-900/40 relative">
            <h2 className="text-3xl font-extrabold text-white mb-2 flex items-center gap-2">
              <Sparkles className="w-7 h-7 text-indigo-400 animate-pulse" />
              Completa tu Onboarding Técnico
            </h2>
            <p className="text-slate-400 text-sm mb-8 leading-relaxed">
              Hola, <span className="font-semibold text-indigo-300">{user?.fullName}</span>. Configura tu perfil académico e introduce tus habilidades iniciales para que el motor de IA pueda calcular tu afinidad con los proyectos disponibles.
            </p>

            <div className="space-y-6">
              {/* Carreras Select */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  1. Selecciona tu Carrera Universitaria
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    'Ingeniería de Sistemas',
                    'Diseño y Desarrollo de Software',
                    'Ingeniería de Redes y Comunicaciones',
                    'Ingeniería de Software'
                  ].map((major) => {
                    const isSelected = selectedMajors.includes(major)
                    return (
                      <button
                        key={major}
                        type="button"
                        onClick={() => toggleMajor(major)}
                        className={`p-3.5 rounded-xl border text-left text-sm font-semibold transition-all cursor-pointer flex justify-between items-center ${
                          isSelected
                            ? 'bg-indigo-500/10 border-indigo-500 text-indigo-200'
                            : 'bg-slate-950/20 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span>{major}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Skills Interactive Select */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  2. Registra tus Habilidades Técnicas (Mínimo 1)
                </label>
                <p className="text-xs text-slate-500 mb-3">
                  Busca tecnologías de tu interés (ej. Java, Spring Boot, React, SQL, Docker) y agrégalas.
                </p>

                {/* Selected Skills list */}
                {selectedSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4 p-3 bg-slate-950/30 rounded-xl border border-slate-800">
                    {selectedSkills.map((skill) => (
                      <button
                        key={skill.id}
                        onClick={() => removeSkill(skill)}
                        className="flex items-center gap-1 bg-indigo-500/20 border border-indigo-500/30 hover:bg-red-500/20 hover:border-red-500/30 hover:text-red-200 text-indigo-200 text-xs font-semibold px-3 py-1.5 rounded-full transition-all cursor-pointer"
                        title="Haga clic para eliminar"
                      >
                        <span>{skill.majors}</span>
                        <Trash2 className="w-3.5 h-3.5 opacity-60" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Skill search box */}
                <div className="relative mb-3">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Code className="w-5 h-5" />
                  </span>
                  <input
                    type="text"
                    value={skillsSearch}
                    onChange={(e) => setSkillsSearch(e.target.value)}
                    placeholder="Escribe para buscar habilidades..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-950/50 border border-slate-800 focus:border-indigo-500 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                  />
                  {searchLoading && (
                    <span className="absolute inset-y-0 right-0 pr-3 flex items-center">
                      <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                    </span>
                  )}
                </div>

                {/* Search Results */}
                {skillsSearch.trim().length > 0 && skillsResults.length > 0 && (
                  <div className="max-h-40 overflow-y-auto p-2 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col gap-1">
                    {skillsResults.map((skill) => (
                      <button
                        key={skill.id}
                        onClick={() => addSkill(skill)}
                        className="w-full flex justify-between items-center text-left text-xs text-slate-300 p-2.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-200 transition-all cursor-pointer"
                      >
                        <span>{skill.majors}</span>
                        <Plus className="w-3.5 h-3.5 text-indigo-400" />
                      </button>
                    ))}
                  </div>
                )}

                {skillsSearch.trim().length > 0 && skillsResults.length === 0 && !searchLoading && (
                  <p className="text-xs text-slate-500 italic mt-1 ml-1">No se encontraron tecnologías que coincidan con la búsqueda.</p>
                )}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800/80 flex items-center justify-between">
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Cerrar Sesión
              </button>

              <button
                type="button"
                onClick={handleOnboardingSubmit}
                className="gradient-btn px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <span>Finalizar Onboarding</span>
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
         3. DASHBOARD MAIN VIEW
         ------------------------------------------------------------- */}
      {view === 'dashboard' && (
        <div className="flex-grow flex flex-col">
          {/* Main Navigation */}
          <nav className="glass-panel mx-4 mt-4 px-6 py-4 rounded-2xl flex items-center justify-between bg-slate-900/60 border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400 shadow-inner">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="block font-bold text-white text-lg tracking-tight">Impulsa Job Panel</span>
                <span className="block text-[10px] text-slate-400 font-semibold tracking-wider uppercase">Panel del Estudiante UTP</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 text-right">
                <span className="block text-xs font-bold text-indigo-300">{user?.fullName}</span>
                <span className="block text-[10px] text-slate-500 font-medium">{user?.email}</span>
              </div>
              <div className="h-8 w-px bg-slate-800 hidden sm:block" />
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl text-slate-400 hover:text-red-400 bg-slate-950/20 hover:bg-red-500/10 border border-slate-800 hover:border-red-500/20 transition-all cursor-pointer"
                title="Cerrar Sesión"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </nav>

          {/* Core Panel Content */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-4">
            
            {/* -------------------------------------------------------------
               3.A LEFT COLUMN: CV BUILDER (7 Cols)
               ------------------------------------------------------------- */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              {/* Tab Navigation for CV parts */}
              <div className="glass-panel p-2.5 rounded-2xl flex flex-wrap gap-1.5 bg-slate-950/40 border-slate-800">
                {[
                  { id: 'personal', label: 'Datos Personales', icon: User },
                  { id: 'education', label: 'Educación', icon: BookOpen },
                  { id: 'experience', label: 'Experiencia', icon: Briefcase },
                  { id: 'projects', label: 'Proyectos', icon: Code },
                  { id: 'settings', label: 'Ajustes Estilo', icon: Palette }
                ].map((tab) => {
                  const Icon = tab.icon
                  const isSelected = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-500/15 text-indigo-200 border border-indigo-500/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Form Content area */}
              <div className="glass-panel p-6 bg-slate-900/30 border-slate-800 flex-grow">
                
                {/* 1. PERSONAL INFO FORM */}
                {activeTab === 'personal' && (
                  <div className="space-y-5 animate-fade-up">
                    <div className="flex justify-between items-center pb-4 border-b border-slate-800/60">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <User className="w-5 h-5 text-indigo-400" />
                        Información Personal
                      </h3>
                      <button
                        onClick={savePersonalInfo}
                        className="gradient-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Guardar Cambios
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Nombre Completo</label>
                        <input
                          type="text"
                          value={personalForm.name}
                          onChange={(e) => setPersonalForm({ ...personalForm, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-950/40 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Correo Electrónico</label>
                        <input
                          type="email"
                          value={personalForm.email}
                          onChange={(e) => setPersonalForm({ ...personalForm, email: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-950/40 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Teléfono Móvil</label>
                        <input
                          type="text"
                          value={personalForm.phone}
                          onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-950/40 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Enlace LinkedIn (Url)</label>
                        <input
                          type="text"
                          value={personalForm.linkedin}
                          onChange={(e) => setPersonalForm({ ...personalForm, linkedin: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-950/40 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Enlace GitHub (Url)</label>
                        <input
                          type="text"
                          value={personalForm.github}
                          onChange={(e) => setPersonalForm({ ...personalForm, github: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-950/40 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Resumen Profesional</label>
                        <textarea
                          rows={4}
                          value={personalForm.summary}
                          onChange={(e) => setPersonalForm({ ...personalForm, summary: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-slate-950/40 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. EDUCATION LIST & FORM */}
                {activeTab === 'education' && (
                  <div className="space-y-6 animate-fade-up">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-slate-800/60">
                      <BookOpen className="w-5 h-5 text-indigo-400" />
                      Historial Educativo
                    </h3>

                    {/* Render List */}
                    {educationList.length === 0 ? (
                      <p className="text-xs text-slate-500 italic p-4 bg-slate-950/20 rounded-xl text-center">Aún no has registrado ningún historial educativo.</p>
                    ) : (
                      <div className="space-y-3">
                        {educationList.map((edu, idx) => (
                          <div key={idx} className="flex justify-between items-center p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl">
                            <div>
                              <span className="block text-sm font-bold text-slate-200">{edu.school}</span>
                              <span className="block text-xs text-slate-400">{edu.degree} ({edu.startYear} - {edu.endYear || 'Presente'})</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeEducation(idx)}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Item Form */}
                    <form onSubmit={addEducation} className="p-4 bg-slate-950/30 border border-indigo-500/20 rounded-xl space-y-4">
                      <span className="block text-xs font-bold text-indigo-400 uppercase tracking-wider">Añadir Nueva Educación</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Universidad / Instituto *</label>
                          <input
                            type="text"
                            value={tempEdu.school}
                            onChange={(e) => setTempEdu({ ...tempEdu, school: e.target.value })}
                            placeholder="Universidad Tecnológica del Perú"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Grado / Título Académico *</label>
                          <input
                            type="text"
                            value={tempEdu.degree}
                            onChange={(e) => setTempEdu({ ...tempEdu, degree: e.target.value })}
                            placeholder="Bachiller en Ingeniería de Sistemas"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Año Inicio *</label>
                          <input
                            type="text"
                            value={tempEdu.startYear}
                            onChange={(e) => setTempEdu({ ...tempEdu, startYear: e.target.value })}
                            placeholder="2022"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Año Fin (o "Presente")</label>
                          <input
                            type="text"
                            value={tempEdu.endYear}
                            onChange={(e) => setTempEdu({ ...tempEdu, endYear: e.target.value })}
                            placeholder="Presente o 2027"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="gradient-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar Educación
                      </button>
                    </form>
                  </div>
                )}

                {/* 3. EXPERIENCE LIST & FORM */}
                {activeTab === 'experience' && (
                  <div className="space-y-6 animate-fade-up">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-slate-800/60">
                      <Briefcase className="w-5 h-5 text-indigo-400" />
                      Experiencia Laboral
                    </h3>

                    {/* Render List */}
                    {experienceList.length === 0 ? (
                      <p className="text-xs text-slate-500 italic p-4 bg-slate-950/20 rounded-xl text-center">Aún no has registrado ninguna experiencia laboral.</p>
                    ) : (
                      <div className="space-y-3">
                        {experienceList.map((exp, idx) => (
                          <div key={idx} className="flex justify-between items-start p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl">
                            <div>
                              <span className="block text-sm font-bold text-slate-200">{exp.company}</span>
                              <span className="block text-xs text-indigo-300 font-semibold mb-1">{exp.role}</span>
                              <span className="block text-xs text-slate-400 mb-2">{exp.startDate} - {exp.endDate || 'Presente'}</span>
                              <p className="text-xs text-slate-400 leading-relaxed max-w-lg">{exp.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeExperience(idx)}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Item Form */}
                    <form onSubmit={addExperience} className="p-4 bg-slate-950/30 border border-indigo-500/20 rounded-xl space-y-4">
                      <span className="block text-xs font-bold text-indigo-400 uppercase tracking-wider">Añadir Nueva Experiencia</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Empresa / Organización *</label>
                          <input
                            type="text"
                            value={tempExp.company}
                            onChange={(e) => setTempExp({ ...tempExp, company: e.target.value })}
                            placeholder="UTP Devs Studio"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Cargo / Rol *</label>
                          <input
                            type="text"
                            value={tempExp.role}
                            onChange={(e) => setTempExp({ ...tempExp, role: e.target.value })}
                            placeholder="Desarrollador Backend Junior"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Fecha Inicio *</label>
                          <input
                            type="text"
                            value={tempExp.startDate}
                            onChange={(e) => setTempExp({ ...tempExp, startDate: e.target.value })}
                            placeholder="2025-01 o Enero 2025"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Fecha Fin (o "Presente")</label>
                          <input
                            type="text"
                            value={tempExp.endDate}
                            onChange={(e) => setTempExp({ ...tempExp, endDate: e.target.value })}
                            placeholder="Presente"
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Descripción del Rol / Logros *</label>
                          <textarea
                            rows={3}
                            value={tempExp.description}
                            onChange={(e) => setTempExp({ ...tempExp, description: e.target.value })}
                            placeholder="Describa brevemente sus funciones, herramientas técnicas y logros..."
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="gradient-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar Experiencia
                      </button>
                    </form>
                  </div>
                )}

                {/* 4. PROJECTS LIST & FORM */}
                {activeTab === 'projects' && (
                  <div className="space-y-6 animate-fade-up">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-slate-800/60">
                      <Code className="w-5 h-5 text-indigo-400" />
                      Proyectos Personales / Portafolio
                    </h3>

                    {/* Render List */}
                    {projectsList.length === 0 ? (
                      <p className="text-xs text-slate-500 italic p-4 bg-slate-950/20 rounded-xl text-center">Aún no has registrado ningún proyecto personal.</p>
                    ) : (
                      <div className="space-y-3">
                        {projectsList.map((proj, idx) => (
                          <div key={idx} className="flex justify-between items-start p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl">
                            <div>
                              <span className="block text-sm font-bold text-slate-200">{proj.title}</span>
                              {proj.link && (
                                <a
                                  href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-indigo-300 font-semibold mb-2 hover:underline"
                                >
                                  <span>{proj.link}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              <p className="text-xs text-slate-400 leading-relaxed max-w-lg">{proj.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeProject(idx)}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Item Form */}
                    <form onSubmit={addProject} className="p-4 bg-slate-950/30 border border-indigo-500/20 rounded-xl space-y-4">
                      <span className="block text-xs font-bold text-indigo-400 uppercase tracking-wider">Añadir Nuevo Proyecto</span>
                      <div className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Título del Proyecto *</label>
                            <input
                              type="text"
                              value={tempProj.title}
                              onChange={(e) => setTempProj({ ...tempProj, title: e.target.value })}
                              placeholder="Sistema E-Commerce Seguro"
                              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Enlace (URL Github / Demo)</label>
                            <input
                              type="text"
                              value={tempProj.link}
                              onChange={(e) => setTempProj({ ...tempProj, link: e.target.value })}
                              placeholder="github.com/usuario/proyecto"
                              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1 font-semibold">Descripción Técnica *</label>
                          <textarea
                            rows={3}
                            value={tempProj.description}
                            onChange={(e) => setTempProj({ ...tempProj, description: e.target.value })}
                            placeholder="Descripción de la tecnología y aportaciones de arquitectura..."
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none"
                            required
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="gradient-btn px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar Proyecto
                      </button>
                    </form>
                  </div>
                )}

                {/* 5. DYNAMIC APPEARANCE / CV SETTINGS */}
                {activeTab === 'settings' && (
                  <div className="space-y-6 animate-fade-up">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-slate-800/60">
                      <Palette className="w-5 h-5 text-indigo-400" />
                      Ajustes Estéticos del CV
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Elige el aspecto visual de tu CV interactivo. Estas preferencias de diseño se almacenarán y reflejarán de manera unificada.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                      {/* Theme Colors */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Color del Tema Accent</label>
                        <div className="flex flex-wrap gap-2.5">
                          {[
                            { name: 'Indigo', value: '#6366f1' },
                            { name: 'Emerald', value: '#10b981' },
                            { name: 'Slate', value: '#475569' },
                            { name: 'Charcoal', value: '#0f172a' },
                            { name: 'Rose', value: '#f43f5e' }
                          ].map((color) => {
                            const isSelected = cvSettings.themeColor.toLowerCase() === color.value.toLowerCase()
                            return (
                              <button
                                key={color.value}
                                onClick={() => saveSettings({ themeColor: color.value })}
                                className="w-8 h-8 rounded-full border-2 transition-all hover:scale-110 cursor-pointer flex items-center justify-center relative"
                                style={{ backgroundColor: color.value, borderColor: isSelected ? 'white' : 'transparent' }}
                                title={color.name}
                              >
                                {isSelected && <Check className="w-4 h-4 text-white drop-shadow" />}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Typography */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Familia Tipográfica</label>
                        <div className="flex flex-col gap-1.5">
                          {[
                            { label: 'Sans-Serif (Moderno)', value: 'font-sans' },
                            { label: 'Serif (Elegante)', value: 'font-serif' },
                            { label: 'Monospace (Técnico)', value: 'font-mono' }
                          ].map((font) => {
                            const isSelected = cvSettings.fontFamily === font.value
                            return (
                              <button
                                key={font.value}
                                onClick={() => saveSettings({ fontFamily: font.value })}
                                className={`text-left text-xs p-2.5 rounded-lg border transition-all cursor-pointer flex justify-between items-center ${
                                  isSelected
                                    ? 'bg-slate-900 border-indigo-500 text-indigo-200 font-bold'
                                    : 'bg-slate-950/20 border-slate-800 text-slate-400 hover:border-slate-700'
                                }`}
                              >
                                <span>{font.label}</span>
                                {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Spacing */}
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Espaciado de Secciones</label>
                        <div className="flex gap-3">
                          {[
                            { label: 'Compacto', value: 'space-y-4' },
                            { label: 'Normal', value: 'space-y-5' },
                            { label: 'Espacioso', value: 'space-y-6' }
                          ].map((space) => {
                            const isSelected = cvSettings.spacing === space.value
                            return (
                              <button
                                key={space.value}
                                onClick={() => saveSettings({ spacing: space.value })}
                                className={`flex-1 text-center text-xs py-2.5 rounded-lg border transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-slate-900 border-indigo-500 text-indigo-200 font-bold'
                                    : 'bg-slate-950/20 border-slate-800 text-slate-400 hover:border-slate-700'
                                }`}
                              >
                                {space.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* CV LIVE PREVIEW PANEL */}
              <div className="glass-panel p-6 bg-white text-slate-900 hover:scale-100 flex flex-col shadow-2xl relative min-h-[300px]">
                {/* Visual Accent top */}
                <div className="absolute top-0 inset-x-0 h-2 rounded-t-2xl" style={{ backgroundColor: cvSettings.themeColor }} />
                
                {/* CV Content wrapped in settings styles */}
                <div className={`flex flex-col ${getSpacingClass(cvSettings.spacing)} ${getFontFamilyClass(cvSettings.fontFamily)}`}>
                  
                  {/* Header Personal */}
                  <div className="flex flex-col md:flex-row md:justify-between border-b pb-4 gap-2" style={{ borderBottomColor: `${cvSettings.themeColor}20` }}>
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight" style={{ color: cvSettings.themeColor }}>
                        {personalForm.name || 'Estudiante UTP'}
                      </h2>
                      <span className="text-xs text-indigo-700 font-bold uppercase tracking-wider">
                        {user?.majors.join(', ') || 'Ingeniería de Sistemas'}
                      </span>
                    </div>

                    <div className="text-left md:text-right text-xs text-slate-500 space-y-0.5">
                      <div className="flex items-center md:justify-end gap-1.5">
                        <Mail className="w-3.5 h-3.5" style={{ color: cvSettings.themeColor }} />
                        <span>{personalForm.email || user?.email}</span>
                      </div>
                      <div className="flex items-center md:justify-end gap-1.5">
                        <Phone className="w-3.5 h-3.5" style={{ color: cvSettings.themeColor }} />
                        <span>{personalForm.phone || '+51 987 654 321'}</span>
                      </div>
                      <div className="flex items-center md:justify-end gap-3 text-slate-400 mt-1">
                        {personalForm.linkedin && (
                          <span className="flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                              <rect x="2" y="9" width="4" height="12"></rect>
                              <circle cx="4" cy="4" r="2"></circle>
                            </svg>
                            LinkedIn
                          </span>
                        )}
                        {personalForm.github && (
                          <span className="flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
                            </svg>
                            GitHub
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Summary */}
                  {personalForm.summary && (
                    <div className="text-xs text-slate-600 leading-relaxed italic border-l-4 pl-3" style={{ borderLeftColor: cvSettings.themeColor }}>
                      "{personalForm.summary}"
                    </div>
                  )}

                  {/* Education Segment */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: cvSettings.themeColor }}>
                      Educación
                    </h4>
                    {educationList.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">No hay historial educativo.</p>
                    ) : (
                      <div className="space-y-2">
                        {educationList.map((edu, idx) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <div>
                              <strong className="text-slate-800 block">{edu.school}</strong>
                              <span className="text-slate-500 block">{edu.degree}</span>
                            </div>
                            <span className="text-slate-400 font-medium">{edu.startYear} - {edu.endYear || 'Presente'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Experience Segment */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: cvSettings.themeColor }}>
                      Experiencia Laboral
                    </h4>
                    {experienceList.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">No hay experiencia laboral registrada.</p>
                    ) : (
                      <div className="space-y-3">
                        {experienceList.map((exp, idx) => (
                          <div key={idx} className="text-xs">
                            <div className="flex justify-between font-bold mb-0.5">
                              <span className="text-slate-800">{exp.company} — <span className="text-slate-500 font-medium">{exp.role}</span></span>
                              <span className="text-slate-400 font-medium">{exp.startDate} - {exp.endDate || 'Presente'}</span>
                            </div>
                            <p className="text-slate-600 leading-relaxed">{exp.description}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Projects Segment */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: cvSettings.themeColor }}>
                      Proyectos
                    </h4>
                    {projectsList.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">No hay proyectos registrados.</p>
                    ) : (
                      <div className="space-y-3">
                        {projectsList.map((proj, idx) => (
                          <div key={idx} className="text-xs">
                            <div className="font-bold text-slate-800 mb-0.5">{proj.title}</div>
                            <p className="text-slate-600 leading-relaxed mb-1">{proj.description}</p>
                            {proj.link && <span className="text-[10px] text-indigo-600 underline font-semibold">{proj.link}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Skills Segment */}
                  {cvData?.skills && cvData.skills.length > 0 && (
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: cvSettings.themeColor }}>
                        Habilidades Técnicas
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {cvData.skills.map((skill) => (
                          <span
                            key={skill.id}
                            className="text-[10px] font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border"
                            style={{ borderColor: `${cvSettings.themeColor}15` }}
                          >
                            {skill.majors}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>

            {/* -------------------------------------------------------------
               3.B RIGHT COLUMN: FREELANCE CHALLENGE & IA MATCH (5 Cols)
               ------------------------------------------------------------- */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Challenge Overview Card */}
              {task && (
                <div className="glass-panel p-6 bg-slate-900/40 border-slate-800 flex flex-col relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
                  
                  <span className="text-[10px] font-extrabold text-indigo-400 tracking-widest uppercase mb-3 flex items-center gap-1.5">
                    <Grid className="w-3.5 h-3.5" />
                    Proyecto Activo InnovaTech
                  </span>

                  <div className="flex items-center gap-4 mb-4">
                    {task.company_logo ? (
                      <img
                        src={task.company_logo}
                        className="w-14 h-14 rounded-2xl object-cover border border-slate-800 glow-accent"
                        alt={task.company_name}
                      />
                    ) : (
                      <div className="w-14 h-14 bg-indigo-500/10 border border-slate-800 rounded-2xl flex items-center justify-center text-indigo-400">
                        <Award className="w-7 h-7" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-lg text-white leading-tight">{task.title}</h3>
                      <span className="text-xs text-indigo-300 font-semibold">{task.company_name}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed mb-5">{task.description}</p>

                  <div className="mb-6">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Habilidades Requeridas:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {/* Spring backend exposes skills required as numeric IDs, but we can match them with common names or tags */}
                      {['Java', 'Spring Boot', 'SQL', 'Microservicios', 'REST API', 'JWT', 'PostgreSQL'].map((tag) => (
                        <span key={tag} className="text-[9px] font-semibold px-2 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-200">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={runAiMatch}
                    disabled={matchLoading}
                    className="gradient-btn w-full py-3.5 rounded-xl font-bold text-sm flex justify-center items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {matchLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Analizando con Gemini AI...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Evaluar Afinidad con IA</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Gemini Loading Spinner */}
              {matchLoading && (
                <div className="glass-panel p-10 bg-slate-900/20 border-indigo-500/30 flex flex-col items-center text-center justify-center animate-pulse min-h-[300px]">
                  <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
                  <h4 className="font-bold text-white mb-1">Invocando a Google Gemini AI 2.5</h4>
                  <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                    Comprando y cruzando tu información académica, habilidades técnicas registradas e historial de proyectos con el reto de InnovaTech Perú...
                  </p>
                </div>
              )}

              {/* Gemini AI Match Result Card */}
              {matchResult && !matchLoading && (
                <div className="glass-panel p-6 bg-slate-900/50 border-slate-800 animate-fade-up flex flex-col relative overflow-hidden">
                  {/* Gauge Ring Glowing Accent background */}
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full blur-3xl opacity-20" style={{ backgroundColor: getScoreColor(matchResult.score_affinity) }} />

                  <span className="text-[10px] font-extrabold tracking-widest uppercase mb-4 flex items-center gap-1.5" style={{ color: getScoreColor(matchResult.score_affinity) }}>
                    <Award className="w-4 h-4" />
                    Resultado de Evaluación IA
                  </span>

                  {/* Circular Score Metrics */}
                  <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-slate-800/60 mb-5">
                    <div className="circle-metric flex-shrink-0">
                      <svg viewBox="0 0 100 100">
                        {/* Track ring */}
                        <circle cx="50" cy="50" r="40" className="circle-bg" />
                        {/* Value ring */}
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          className="circle-fill"
                          stroke={getScoreColor(matchResult.score_affinity)}
                          strokeDasharray="251.2"
                          strokeDashoffset={251.2 - (251.2 * matchResult.score_affinity) / 100}
                        />
                      </svg>
                      {/* Percent Center text */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-extrabold text-white leading-none">{matchResult.score_affinity}%</span>
                        <span className="text-[9px] uppercase tracking-widest font-bold text-slate-400 mt-1">Score</span>
                      </div>
                    </div>

                    <div className="text-center sm:text-left">
                      <span className="block text-xs font-bold text-slate-400 mb-1">Índice de Compatibilidad</span>
                      <h4 className="text-lg font-extrabold text-white leading-tight">
                        {matchResult.score_affinity >= 80 ? '¡Match Excelente!' : matchResult.score_affinity >= 50 ? 'Match Favorable' : 'Camino por Desarrollar'}
                      </h4>
                      <p className="text-[10px] text-slate-500 leading-relaxed mt-1">
                        Calculado dinámicamente mediante el motor semántico de Gemini cruzando skills técnicas registradas.
                      </p>
                    </div>
                  </div>

                  {/* Gemini Rationale Analysis */}
                  <div className="mb-5">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Análisis de la IA:</span>
                    <div className="p-3.5 bg-slate-950/40 border border-slate-800/80 rounded-xl">
                      <p className="text-xs text-slate-300 leading-relaxed italic">
                        "{matchResult.majors}"
                      </p>
                    </div>
                  </div>

                  {/* Suggested Skills to Learn */}
                  {matchResult.suggested_skills && matchResult.suggested_skills.length > 0 && (
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Habilidades a Reforzar Sugeridas:</span>
                      <div className="flex flex-col gap-2">
                        {matchResult.suggested_skills.map((skill, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-400">
                            <ChevronRight className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                            <span className="leading-snug">{skill}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Spacer footer */}
      <footer className="py-8 text-center text-xs text-slate-500 mt-auto border-t border-slate-800/30">
        <p>© 2026 Impulsa Job UTP. Ecosistema Tecnológico de Integración.</p>
      </footer>
    </div>
  )
}

export default App
