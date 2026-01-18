import { useState, useRef } from 'react';
import { App, Screenshot } from '../../types';
import { updateApp } from '../../services/appService';
import { uploadImage, deleteImage, getImagePathFromURL } from '../../services/imageService';
import { Timestamp } from 'firebase/firestore';

interface ScreenshotSectionProps {
  app: App;
}

export const ScreenshotSection = ({ app }: ScreenshotSectionProps) => {
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processImage = async (file: File) => {
    if (uploading) return;

    // 이미지 파일만 허용
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    setUploading(true);
    try {
      const imageURL = await uploadImage(app.id, file);
      const currentScreenshots = app.screenshots || [];
      const newScreenshot: Screenshot = {
        id: Date.now().toString(),
        url: imageURL,
        date: Timestamp.now(),
      };
      await updateApp(app.id, {
        screenshots: [...currentScreenshots, newScreenshot],
      });
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 2000);
    } catch (error) {
      console.error('이미지 업로드 실패:', error);
      alert('이미지 업로드에 실패했습니다.');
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
    await processImage(file);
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

    const files = Array.from(e.dataTransfer.files).filter((file) =>
      file.type.startsWith('image/')
    );
    if (files.length === 0) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    for (const file of files) {
      await processImage(file);
    }
  };

  const handleDeleteImage = async (screenshot: Screenshot) => {
    if (!confirm('정말로 이 이미지를 삭제하시겠습니까?')) return;

    try {
      // Firebase Storage에서 이미지 삭제
      const imagePath = getImagePathFromURL(screenshot.url);
      await deleteImage(imagePath);

      // 앱의 스크린샷 목록에서 제거
      const updatedScreenshots = app.screenshots.filter((s) => s.id !== screenshot.id);
      await updateApp(app.id, { screenshots: updatedScreenshots });
    } catch (error) {
      console.error('이미지 삭제 실패:', error);
      alert('이미지 삭제에 실패했습니다.');
    }
  };

  const handleStartEditComment = (screenshot: Screenshot) => {
    setEditingCommentId(screenshot.id);
    setCommentText(screenshot.comment || '');
  };

  const handleCancelEditComment = () => {
    setEditingCommentId(null);
    setCommentText('');
  };

  const handleSaveComment = async (screenshotId: string) => {
    try {
      const updatedScreenshots = app.screenshots.map((s) =>
        s.id === screenshotId ? { ...s, comment: commentText } : s
      );
      await updateApp(app.id, { screenshots: updatedScreenshots });
      setEditingCommentId(null);
      setCommentText('');
    } catch (error) {
      console.error('댓글 저장 실패:', error);
      alert('댓글 저장에 실패했습니다.');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-2xl font-bold text-gray-800">스크린샷</h2>
        <div className="flex items-center gap-2">
          {uploadSuccess && (
            <span className="text-sm text-green-600 font-medium">
              파일이 업로드 되었습니다
            </span>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            id="screenshot-upload"
          />
          <label
            htmlFor="screenshot-upload"
            className={`inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer ${
              uploading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {uploading ? '업로드 중...' : '+ 이미지 업로드'}
          </label>
        </div>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors mb-6 ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50'
        } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <p className="text-xs text-gray-600 mb-1">
          이미지를 여기에 드래그 앤 드롭하거나
        </p>
        <label
          htmlFor="screenshot-upload"
          className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
        >
          클릭하여 이미지 선택
        </label>
      </div>

      {app.screenshots.length === 0 ? (
        <p className="text-gray-500">등록된 스크린샷이 없습니다.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {app.screenshots.map((screenshot) => (
            <div key={screenshot.id} className="border border-gray-200 rounded-lg p-2">
              <div className="relative group">
                <img
                  src={screenshot.url}
                  alt={`스크린샷`}
                  className="w-full h-48 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => setSelectedImage(screenshot.url)}
                />
                <button
                  onClick={() => handleDeleteImage(screenshot)}
                  className="absolute top-2 right-2 bg-red-600 text-white px-2 py-1 rounded text-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
                >
                  삭제
                </button>
              </div>
              <div className="mt-2">
                {editingCommentId === screenshot.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={2}
                      placeholder="댓글을 입력하세요..."
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveComment(screenshot.id)}
                        className="flex-1 bg-blue-600 text-white px-2 py-1 rounded text-xs hover:bg-blue-700"
                      >
                        저장
                      </button>
                      <button
                        onClick={handleCancelEditComment}
                        className="flex-1 bg-gray-300 text-gray-700 px-2 py-1 rounded text-xs hover:bg-gray-400"
                      >
                        취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {screenshot.comment ? (
                      <p className="text-sm text-gray-700 mb-1">{screenshot.comment}</p>
                    ) : (
                      <p className="text-xs text-gray-400 mb-1">댓글이 없습니다.</p>
                    )}
                    <button
                      onClick={() => handleStartEditComment(screenshot)}
                      className="text-xs text-blue-600 hover:text-blue-800"
                    >
                      {screenshot.comment ? '수정' : '댓글 추가'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-7xl max-h-[90vh] p-4">
            <img
              src={selectedImage}
              alt="확대된 스크린샷"
              className="max-w-full max-h-[90vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-6 right-6 bg-white text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-200 text-lg font-bold"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
