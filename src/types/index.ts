import { Timestamp } from 'firebase/firestore';

export type AppStatus = 'planning' | 'developing' | 'completed';

export interface FileInfo {
  id: string;
  name: string;
  url: string;
  size?: number;
  type?: string;
  date: Timestamp;
}

export interface Report {
  id: string;
  title: string;
  content: string;  // 마크다운
  date: Timestamp;
  files?: FileInfo[];
}

export interface Prompt {
  id: string;
  prompt: string;
  response?: string;
  date: Timestamp;
  tags?: string[];
  files?: FileInfo[];
}

export interface Memo {
  id: string;
  content: string;
  date: Timestamp;
  files?: FileInfo[];
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  solution?: string;
  status: 'open' | 'resolved';
  date: Timestamp;
  files?: FileInfo[];
}

export interface Screenshot {
  id: string;
  url: string;
  comment?: string;
  date: Timestamp;
}

export interface App {
  id: string;
  name: string;
  description: string;
  version: string;
  status: AppStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  planning: string;           // 마크다운 기획 문서
  planningFiles?: FileInfo[]; // 기획 관련 파일
  progressReports: Report[];  // 중간보고서 배열
  completionReport: string;   // 완료보고서 (마크다운)
  completionReportFiles?: FileInfo[]; // 완료보고서 관련 파일
  promptHistory: Prompt[];    // 프롬프트 히스토리 배열
  memos: Memo[];             // 메모 배열
  troubleshooting: Issue[];  // 트러블슈팅 이슈 배열
  screenshots: Screenshot[];  // 스크린샷 배열
  basicInfoFiles?: FileInfo[]; // 기본정보 관련 파일
}

export interface CreateAppInput {
  name: string;
  description: string;
  version: string;
  status: AppStatus;
}

// // 명시적 타입 re-export (verbatimModuleSyntax 호환)
// export type { App, AppStatus, Report, Prompt, Memo, Issue, CreateAppInput };