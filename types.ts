
export interface UserData {
  uid: string;
  email: string;
  role: 'learner' | 'admin';
  approved: boolean;
  feeBalance: number;
  unlockCode?: string;
  curriculum?: Curriculum;
  exams?: { [key: string]: ExamAttempt };
  unitProgress?: { [key: string]: UnitProgress };
}

export type ExamType = 'First Test' | 'Second Test' | 'End of Semester Exam';

export type ExamStatus = 'locked' | 'pending_payment' | 'pending_approval' | 'ready_to_take' | 'completed';

export interface ExamAttempt {
    id: string;
    semester: number;
    type: ExamType;
    status: ExamStatus;
    cost: number;
    score?: number;
}

export interface YoutubeVideo {
  id: string;
  title: string;
  thumbnail?: string;
}

export interface Unit {
  unit: number;
  title: string;
  description: string;
  projects: string[];
  timeline: string;
}

export interface Semester {
  semester: number;
  title: string;
  units: Unit[];
}

export interface Curriculum {
  programLevel: string;
  fieldOfStudy: string;
  semesters: Semester[];
}

export interface LearningModuleContent {
  learningObjectives: string[];
  youtubeVideos: YoutubeVideo[];
  readingTopics: string[];
  projectSuggestion: string;
}

export type UnitStatus = 'locked' | 'pending_approval' | 'approved' | 'in_progress' | 'completed';

export interface UnitProgress {
    id: string;
    semester: number;
    unit: number;
    title: string;
    status: UnitStatus;
}
