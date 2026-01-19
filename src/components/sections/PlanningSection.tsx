import { useState, useEffect, useRef } from 'react';
import { App } from '../../types';
import { updateApp } from '../../services/appService';
import { MarkdownEditor } from '../MarkdownEditor';
import { uploadFile, deleteFile } from '../../services/imageService';

interface PlanningSectionProps {
  app: App;
}

export const PlanningSection = ({ app }: PlanningSectionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [planning, setPlanning] = useState(app.planning || '');
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPlanning(app.planning || '');
  }, [app.planning]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateApp(app.id, { planning });
      setIsSaving(false);
      setIsEditing(false);
    } catch (error) {
      console.error('저장 실패:', error);
      alert('저장에 실패했습니다.');
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setPlanning(app.planning || '');
    setIsEditing(false);
  };

  const processFile = async (file: File) => {
    if (uploading) return;
    
    setUploading(true);
    try {
      const fileInfo = await uploadFile(app.id, 'planning', file);
      const currentFiles = app.planningFiles || [];
      await updateApp(app.id, {
        planningFiles: [...currentFiles, fileInfo],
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
      const updatedFiles = (app.planningFiles || []).filter(
        (f) => f.id !== fileInfo.id
      );
      await updateApp(app.id, { planningFiles: updatedFiles });
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">기획</h2>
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
        <>
          <MarkdownEditor
            value={planning}
            onChange={setPlanning}
            placeholder="앱 기획 내용을 마크다운으로 작성하세요..."
          />
          <div className="mt-4 flex items-center gap-3">
            <div className="flex gap-3 flex-1">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isSaving ? '저장 중...' : '저장'}
              </button>
              <button
                onClick={handleCancel}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                취소
              </button>
            </div>
            <div className="w-1/4">
              <div className="flex items-center gap-2 mb-1">
                {uploadSuccess && (
                  <span className="text-xs text-green-600 font-medium">
                    파일이 업로드 되었습니다
                  </span>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                id="planning-file-upload"
              />
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-lg p-2 text-center transition-colors ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 bg-gray-50'
                } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <p className="text-xs text-gray-600 mb-1">
                  파일 드래그 앤 드롭
                </p>
                <label
                  htmlFor="planning-file-upload"
                  className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
                >
                  클릭
                </label>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="prose max-w-none border border-gray-200 rounded-lg p-4 bg-gray-50 min-h-[200px]">
          {planning ? (
            <div className="whitespace-pre-wrap text-gray-800">{planning}</div>
          ) : (
            <p className="text-gray-500">기획 내용이 없습니다.</p>
          )}
        </div>
      )}
      {!isEditing && (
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
                id="planning-file-upload"
              />
              <label
                htmlFor="planning-file-upload"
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
              htmlFor="planning-file-upload"
              className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
            >
              클릭하여 파일 선택
            </label>
          </div>
        {app.planningFiles && app.planningFiles.length > 0 ? (
          <div className="space-y-2">
            {app.planningFiles.map((file) => (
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
      )}
    </div>
  );
};
