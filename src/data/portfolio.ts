/**
 * Content loader. ALL editable content lives in src/content/portfolio.json —
 * edit it through the /admin Content Studio on the live site, or edit the
 * JSON directly. Never hard-code copy in components.
 */
import content from "../content/portfolio.json";

export interface ProjectLinks {
  live: string;
  repo: string;
  video: string;
}

export interface Project {
  id: string;
  tab: string;
  headline: string;
  title: string;
  category: string;
  badge: string;
  description: string;
  problem: string;
  architecture: string;
  highlights: string[];
  technologies: string[];
  /** Built-in artwork key (see ProjectArtwork in routes/index) or any image URL. */
  image: string;
  imageAlt: string;
  links: ProjectLinks;
  status: string;
}

export interface SkillGroup {
  title: string;
  proof: string;
  items: string[];
}

export interface ExperienceItem {
  role: string;
  company: string;
  location: string;
  status: string;
  project: string;
  contributions: string[];
  technologies: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  date: string;
}

export interface PortfolioContent {
  personal: {
    name: string;
    role: string;
    email: string;
    phone: string;
    github: string;
    linkedin: string;
    resumePath: string;
    resumeFilename: string;
    availability: string;
  };
  navigation: { id: string; label: string }[];
  hero: {
    eyebrow: string;
    headlineLines: string[];
    introduction: string;
    stats: { value: string; label: string }[];
  };
  about: {
    heading: string;
    paragraphs: string[];
    academic: { course: string; years: string; cgpa: string };
  };
  experience: ExperienceItem[];
  projects: Project[];
  skills: SkillGroup[];
  technologies: { name: string; simpleIcon: string }[];
  certifications: Certification[];
  contact: { heading: string; body: string };
}

export const portfolio = content as unknown as PortfolioContent;

/** Raw JSON, for the /admin editor's import/export/publish flow. */
export const portfolioJson = content;
