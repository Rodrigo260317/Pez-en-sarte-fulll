// Impulsa Job API Integration Layer
// Manages local storage token persistence and communications with the Spring Boot backend

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// Helper to get authorization headers
function getHeaders(contentType: string = 'application/json'): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': contentType,
  };
  const token = localStorage.getItem('impulsa_jwt_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// Request Wrapper
async function request<T>(url: string, options: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || `HTTP error! Status: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

// Auth Types
export interface UserContext {
  id: string;
  email: string;
  fullName: string;
  majors: string[];
}

export interface LoginResponse {
  token: string;
  user: UserContext;
}

export interface Skill {
  id: number;
  majors: string; // "majors" represents the skill name in backend payload
}

export interface PersonalInfo {
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  github: string;
  summary: string;
}

export interface EducationItem {
  school: string;
  degree: string;
  startYear: string;
  endYear: string;
}

export interface ExperienceItem {
  company: string;
  role: string;
  description: string;
  startDate: string;
  endDate: string;
}

export interface ProjectItem {
  title: string;
  description: string;
  link: string;
}

export interface CvData {
  personal_info: PersonalInfo;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: Skill[];
}

export interface CvSettings {
  themeColor: string;
  fontFamily: string;
  spacing: string;
}

export interface Task {
  task_id: string;
  title: string;
  company_name: string;
  company_logo: string;
  description: string;
  skills_required: number[];
}

export interface MatchResult {
  score_affinity: number;
  majors: string; // "majors" represents the explanation of the match in backend payload
  suggested_skills: string[];
}

export const api = {
  // Authentication
  async loginWithSso(email: string): Promise<LoginResponse> {
    const data = await request<LoginResponse>(`${API_BASE}/api/auth/login/sso`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ssoToken: email }),
    });
    // Persist JWT token
    if (data.token) {
      localStorage.setItem('impulsa_jwt_token', data.token);
      localStorage.setItem('impulsa_user', JSON.stringify(data.user));
    }
    return data;
  },

  logout(): void {
    localStorage.removeItem('impulsa_jwt_token');
    localStorage.removeItem('impulsa_user');
  },

  isLoggedIn(): boolean {
    return !!localStorage.getItem('impulsa_jwt_token');
  },

  getCurrentUser(): UserContext | null {
    const userStr = localStorage.getItem('impulsa_user');
    return userStr ? JSON.parse(userStr) : null;
  },

  async getUserContext(): Promise<{ user_id: string; majors: string[]; verified: boolean }> {
    return request(`${API_BASE}/api/auth/user/context`, {
      method: 'GET',
      headers: getHeaders(),
    });
  },

  // Skills
  async searchSkills(query: string): Promise<Skill[]> {
    return request(`${API_BASE}/api/skills/search?q=${encodeURIComponent(query)}`, {
      method: 'GET',
      headers: getHeaders(),
    });
  },

  // Onboarding Survey
  async saveOnboarding(majors: string[], skillIds: number[]): Promise<{ status: string; message: string }> {
    const response = await request<{ status: string; message: string }>(`${API_BASE}/api/onboarding/survey`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ majors, skills: skillIds }),
    });
    
    // Update local cached user context with new majors
    const user = this.getCurrentUser();
    if (user) {
      user.majors = majors;
      localStorage.setItem('impulsa_user', JSON.stringify(user));
    }
    
    return response;
  },

  // CV Data
  async getCvData(): Promise<CvData> {
    return request<CvData>(`${API_BASE}/api/cv/data`, {
      method: 'GET',
      headers: getHeaders(),
    });
  },

  async updateCvSection(section: 'personal' | 'education' | 'experience' | 'projects', data: any): Promise<{ status: string }> {
    return request<{ status: string }>(`${API_BASE}/api/cv/data`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({
        section,
        majors: data, // Must use "majors" key according to backend CvController update logic
      }),
    });
  },

  // CV Settings
  async getCvSettings(): Promise<CvSettings> {
    return request<CvSettings>(`${API_BASE}/api/cv/settings`, {
      method: 'GET',
      headers: getHeaders(),
    });
  },

  async updateCvSettings(settings: Partial<CvSettings>): Promise<{ status: string }> {
    return request<{ status: string }>(`${API_BASE}/api/cv/settings`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(settings),
    });
  },

  // Tasks (Freelance Challenge)
  async getDemoTask(): Promise<Task> {
    return request<Task>(`${API_BASE}/api/tasks/prueba`, {
      method: 'GET',
      headers: getHeaders(),
    });
  },

  // AI Matching
  async analyzeMatch(taskId: string): Promise<MatchResult> {
    return request<MatchResult>(`${API_BASE}/api/ai/match`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ task_id: taskId }),
    });
  },
};
