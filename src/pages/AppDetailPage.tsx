import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { subscribeApp, deleteApp } from '../services/appService';
import { App } from '../types';
import { BasicInfoSection } from '../components/sections/BasicInfoSection';
import { PlanningSection } from '../components/sections/PlanningSection';
import { ReportsSection } from '../components/sections/ReportsSection';
import { PromptHistorySection } from '../components/sections/PromptHistorySection';
import { MemoSection } from '../components/sections/MemoSection';
import { TroubleshootingSection } from '../components/sections/TroubleshootingSection';
import { ScreenshotSection } from '../components/sections/ScreenshotSection';

type TabType =
  | 'basic'
  | 'planning'
  | 'reports'
  | 'prompts'
  | 'memos'
  | 'troubleshooting'
  | 'screenshots';

const tabs: { id: TabType; label: string }[] = [
  { id: 'basic', label: '기본 정보' },
  { id: 'planning', label: '기획' },
  { id: 'reports', label: '보고서' },
  { id: 'prompts', label: '프롬프트 히스토리' },
  { id: 'memos', label: '메모' },
  { id: 'troubleshooting', label: '트러블슈팅' },
  { id: 'screenshots', label: '스크린샷' },
];

export const AppDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<App | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('basic');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!id) return;

    const unsubscribe = subscribeApp(id, (appData) => {
      setApp(appData);
    });

    return () => unsubscribe();
  }, [id]);

  const handleDelete = async () => {
    if (!id) return;

    try {
      await deleteApp(id);
      navigate('/');
    } catch (error) {
      console.error('앱 삭제 실패:', error);
      alert('앱 삭제에 실패했습니다.');
    }
  };

  if (!app) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/')}
                className="text-gray-600 hover:text-gray-800"
              >
                ← 목록으로
              </button>
              <h1 className="text-2xl font-bold text-gray-800">{app.name}</h1>
            </div>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              삭제
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="bg-white rounded-lg shadow-sm">
          <div className="border-b border-gray-200">
            <div className="flex overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-4 font-medium whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'basic' && <BasicInfoSection app={app} />}
            {activeTab === 'planning' && <PlanningSection app={app} />}
            {activeTab === 'reports' && <ReportsSection app={app} />}
            {activeTab === 'prompts' && <PromptHistorySection app={app} />}
            {activeTab === 'memos' && <MemoSection app={app} />}
            {activeTab === 'troubleshooting' && (
              <TroubleshootingSection app={app} />
            )}
            {activeTab === 'screenshots' && <ScreenshotSection app={app} />}
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">앱 삭제 확인</h2>
            <p className="text-gray-600 mb-6">
              정말로 이 앱을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                삭제
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
