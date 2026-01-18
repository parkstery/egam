import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  Timestamp,
  onSnapshot,
  QuerySnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import { App, CreateAppInput, Report, Prompt, Memo, Issue } from '../types';

const APPS_COLLECTION = 'apps';

// 앱 목록 가져오기
export const getApps = async (): Promise<App[]> => {
  const q = query(collection(db, APPS_COLLECTION), orderBy('updatedAt', 'desc'));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as App[];
};

// 앱 실시간 구독
export const subscribeApps = (
  callback: (apps: App[]) => void
): (() => void) => {
  const q = query(collection(db, APPS_COLLECTION), orderBy('updatedAt', 'desc'));
  return onSnapshot(q, (snapshot: QuerySnapshot<DocumentData>) => {
    const apps = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as App[];
    callback(apps);
  });
};

// 앱 가져오기
export const getApp = async (id: string): Promise<App | null> => {
  const docRef = doc(db, APPS_COLLECTION, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as App;
  }
  return null;
};

// 앱 실시간 구독 (단일)
export const subscribeApp = (
  id: string,
  callback: (app: App | null) => void
): (() => void) => {
  const docRef = doc(db, APPS_COLLECTION, id);
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      callback({ id: docSnap.id, ...docSnap.data() } as App);
    } else {
      callback(null);
    }
  });
};

// 앱 생성
export const createApp = async (input: CreateAppInput): Promise<string> => {
  const now = Timestamp.now();
  const newApp = {
    ...input,
    planning: '',
    planningFiles: [],
    progressReports: [],
    completionReport: '',
    completionReportFiles: [],
    promptHistory: [],
    memos: [],
    troubleshooting: [],
    screenshots: [],
    basicInfoFiles: [],
    createdAt: now,
    updatedAt: now,
  };
  const docRef = await addDoc(collection(db, APPS_COLLECTION), newApp);
  return docRef.id;
};

// 앱 업데이트
export const updateApp = async (
  id: string,
  updates: Partial<App>
): Promise<void> => {
  const docRef = doc(db, APPS_COLLECTION, id);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
};

// 앱 삭제
export const deleteApp = async (id: string): Promise<void> => {
  const docRef = doc(db, APPS_COLLECTION, id);
  await deleteDoc(docRef);
};

// 중간보고서 추가
export const addProgressReport = async (
  appId: string,
  report: Omit<Report, 'id' | 'date'>
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const newReport: Report = {
    ...report,
    id: Date.now().toString(),
    date: Timestamp.now(),
  };
  
  await updateApp(appId, {
    progressReports: [...app.progressReports, newReport],
  });
};

// 중간보고서 업데이트
export const updateProgressReport = async (
  appId: string,
  reportId: string,
  updates: Partial<Omit<Report, 'id' | 'date'>>
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const updatedReports = app.progressReports.map((r) =>
    r.id === reportId ? { ...r, ...updates } : r
  );
  
  await updateApp(appId, { progressReports: updatedReports });
};

// 중간보고서 삭제
export const deleteProgressReport = async (
  appId: string,
  reportId: string
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const filteredReports = app.progressReports.filter((r) => r.id !== reportId);
  await updateApp(appId, { progressReports: filteredReports });
};

// 프롬프트 추가
export const addPrompt = async (
  appId: string,
  prompt: Omit<Prompt, 'id' | 'date'>
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const newPrompt: Prompt = {
    ...prompt,
    id: Date.now().toString(),
    date: Timestamp.now(),
  };
  
  await updateApp(appId, {
    promptHistory: [...app.promptHistory, newPrompt],
  });
};

// 프롬프트 업데이트
export const updatePrompt = async (
  appId: string,
  promptId: string,
  updates: Partial<Omit<Prompt, 'id' | 'date'>>
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const updatedPrompts = app.promptHistory.map((p) =>
    p.id === promptId ? { ...p, ...updates } : p
  );
  
  await updateApp(appId, { promptHistory: updatedPrompts });
};

// 프롬프트 삭제
export const deletePrompt = async (
  appId: string,
  promptId: string
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const filteredPrompts = app.promptHistory.filter((p) => p.id !== promptId);
  await updateApp(appId, { promptHistory: filteredPrompts });
};

// 메모 추가
export const addMemo = async (
  appId: string,
  content: string
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const newMemo: Memo = {
    id: Date.now().toString(),
    content,
    date: Timestamp.now(),
  };
  
  await updateApp(appId, {
    memos: [...app.memos, newMemo],
  });
};

// 메모 업데이트
export const updateMemo = async (
  appId: string,
  memoId: string,
  content: string
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const updatedMemos = app.memos.map((m) =>
    m.id === memoId ? { ...m, content } : m
  );
  
  await updateApp(appId, { memos: updatedMemos });
};

// 메모 삭제
export const deleteMemo = async (
  appId: string,
  memoId: string
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const filteredMemos = app.memos.filter((m) => m.id !== memoId);
  await updateApp(appId, { memos: filteredMemos });
};

// 트러블슈팅 이슈 추가
export const addIssue = async (
  appId: string,
  issue: Omit<Issue, 'id' | 'date'>
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const newIssue: Issue = {
    ...issue,
    id: Date.now().toString(),
    date: Timestamp.now(),
  };
  
  await updateApp(appId, {
    troubleshooting: [...app.troubleshooting, newIssue],
  });
};

// 트러블슈팅 이슈 업데이트
export const updateIssue = async (
  appId: string,
  issueId: string,
  updates: Partial<Omit<Issue, 'id' | 'date'>>
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const updatedIssues = app.troubleshooting.map((i) =>
    i.id === issueId ? { ...i, ...updates } : i
  );
  
  await updateApp(appId, { troubleshooting: updatedIssues });
};

// 트러블슈팅 이슈 삭제
export const deleteIssue = async (
  appId: string,
  issueId: string
): Promise<void> => {
  const app = await getApp(appId);
  if (!app) throw new Error('App not found');
  
  const filteredIssues = app.troubleshooting.filter((i) => i.id !== issueId);
  await updateApp(appId, { troubleshooting: filteredIssues });
};
