import { useState, useRef } from 'react';
import { App, AppStatus } from '../../types';
import { updateApp } from '../../services/appService';
import { uploadFile, deleteFile } from '../../services/imageService';

interface BasicInfoSectionProps {
  app: App;
}

export const BasicInfoSection = ({ app }: BasicInfoSectionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: app.name,
    description: app.description,
    version: app.version,
    status: app.status,
  });

  const handleSave = async () => {
    try {
      await updateApp(app.id, formData);
      setIsEditing(false);
    } catch (error) {
      console.error('업데이트 실패:', error);
      alert('업데이트에 실패했습니다.');
    }
  };

  const handleCancel = () => {
    setFormData({
      name: app.name,
      description: app.description,
      version: app.version,
      status: app.status,
    });
    setIsEditing(false);
  };

  const processFile = async (file: File) => {
    if (uploading) return;
    
    setUploading(true);
    try {
      const fileInfo = await uploadFile(app.id, 'basicInfo', file);
      const currentFiles = app.basicInfoFiles || [];
      await updateApp(app.id, {
        basicInfoFiles: [...currentFiles, fileInfo],
      });
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 2000);
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!uploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      await processFile(file);
    }
  };

  const handleDeleteFile = async (fileInfo: { url: string; id: string }) => {
    if (!confirm('정말로 이 파일을 삭제하시겠습니까?')) return;

    try {
      await deleteFile(fileInfo.url);
      const updatedFiles = (app.basicInfoFiles || []).filter(
        (f) => f.id !== fileInfo.id
      );
      await updateApp(app.id, { basicInfoFiles: updatedFiles });
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">기본 정보</h2>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            편집
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              앱 이름
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              설명
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={4}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              버전
            </label>
            <input
              type="text"
              value={formData.version}
              onChange={(e) =>
                setFormData({ ...formData, version: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              상태
            </label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as AppStatus })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="planning">기획 중</option>
              <option value="developing">개발 중</option>
              <option value="completed">완료</option>
            </select>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              저장
            </button>
            <button
              onClick={handleCancel}
              className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
            >
              취소
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              앱 이름
            </label>
            <p className="text-lg text-gray-800">{app.name}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              설명
            </label>
            <p className="text-gray-800 whitespace-pre-wrap">
              {app.description || '설명이 없습니다.'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              버전
            </label>
            <p className="text-gray-800">{app.version}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">
              상태
            </label>
            <span
              className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                app.status === 'planning'
                  ? 'bg-yellow-100 text-yellow-800'
                  : app.status === 'developing'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-green-100 text-green-800'
              }`}
            >
              {app.status === 'planning'
                ? '기획 중'
                : app.status === 'developing'
                ? '개발 중'
                : '완료'}
            </span>
          </div>
          <div className="text-sm text-gray-500">
            <p>
              생성일:{' '}
              {app.createdAt?.toDate?.().toLocaleString('ko-KR') ||
                '알 수 없음'}
            </p>
            <p>
              수정일:{' '}
              {app.updatedAt?.toDate?.().toLocaleString('ko-KR') ||
                '알 수 없음'}
            </p>
          </div>
          <div className="mt-6">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">
                첨부 파일
              </label>
              <div className="flex items-center gap-2">
                {uploadSuccess && (
                  <span className="text-sm text-green-600 font-medium">
                    파일이 업로드 되었습니다
                  </span>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="basicInfo-file-upload"
                />
                <label
                  htmlFor="basicInfo-file-upload"
                  className={`inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer text-sm ${
                    uploading ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {uploading ? '업로드 중...' : '+ 파일 업로드'}
                </label>
              </div>
            </div>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
                isDragging
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 bg-gray-50'
              } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <p className="text-xs text-gray-600 mb-1">
                파일을 여기에 드래그 앤 드롭하거나
              </p>
              <label
                htmlFor="basicInfo-file-upload"
                className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
              >
                클릭하여 파일 선택
              </label>
            </div>
            {app.basicInfoFiles && app.basicInfoFiles.length > 0 ? (
              <div className="space-y-2">
                {app.basicInfoFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <span className="text-gray-800 flex items-center gap-2">
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        <span>{file.name}</span>
                      </span>
                      {file.size && (
                        <span className="text-sm text-gray-500">
                          {(file.size / 1024).toFixed(2)} KB
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm px-2 py-1 rounded hover:bg-blue-50"
                      >
                        읽기
                      </a>
                      <a
                        href={file.url}
                        download={file.name}
                        className="text-green-600 hover:text-green-800 text-sm px-2 py-1 rounded hover:bg-green-50"
                      >
                        다운로드
                      </a>
                      <button
                        onClick={() => handleDeleteFile(file)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">첨부된 파일이 없습니다.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
