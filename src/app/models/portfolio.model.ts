export interface SocialLink {
  label: string;
  url: string;
  icon: 'github' | 'linkedin' | 'email' | 'phone';
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  location: string;
  period: string;
  current?: boolean;
  summary: string[];
  highlights?: string[];
  techStack: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  organization: string;
  domain:
    | 'Compliance'
    | 'Healthcare'
    | 'Real Estate'
    | 'Fintech'
    | 'Insurance'
    | 'Personal / Open Source';
  tools: string[];
  description: string;
  liveUrl?: string;
  repoUrl?: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  location: string;
  year: string;
}

export interface SeoConfig {
  title: string;
  description: string;
  url: string;
  keywords: string[];
}

export interface PortfolioConfig {
  seo: SeoConfig;
  profile: {
    name: string;
    headline: string;
    preferredLocation: string;
    email: string;
    phone: string;
    tagline: string;
    summary: string[];
    languages: string[];
    socials: SocialLink[];
  };
  coreCompetencies: string[];
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  softSkills: string[];
}
