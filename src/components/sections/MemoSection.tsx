import { useState, useRef } from 'react';
import { App } from '../../types';
import { addMemo, deleteMemo, updateMemo, updateApp } from '../../services/appService';
import { uploadFile, deleteFile } from '../../services/imageService';

interface MemoSectionProps {
  app: App;
}

export const MemoSection = ({ app }: MemoSectionProps) => {
  const [newMemoContent, setNewMemoContent] = useState('');
  const [editingMemoId, setEditingMemoId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [uploadingMemo, setUploadingMemo] = useState<string | null>(null);
  const [draggingMemo, setDraggingMemo] = useState<string | null>(null);
  const memoFileInputRef = useRef<HTMLInputElement>(null);

  const handleAddMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoContent.trim()) return;

    try {
      await addMemo(app.id, newMemoContent);
      setNewMemoContent('');
    } catch (error) {
      console.error('메모 추가 실패:', error);
      alert('메모 추가에 실패했습니다.');
    }
  };

  const handleStartEdit = (memoId: string, content: string) => {
    setEditingMemoId(memoId);
    setEditingContent(content);
  };

  const handleCancelEdit = () => {
    setEditingMemoId(null);
    setEditingContent('');
  };

  const handleSaveEdit = async (memoId: string) => {
    if (!editingContent.trim()) return;

    try {
      await updateMemo(app.id, memoId, editingContent);
      setEditingMemoId(null);
      setEditingContent('');
    } catch (error) {
      console.error('메모 수정 실패:', error);
      alert('메모 수정에 실패했습니다.');
    }
  };

  const handleDeleteMemo = async (memoId: string) => {
    if (!confirm('정말로 이 메모를 삭제하시겠습니까?')) return;

    try {
      await deleteMemo(app.id, memoId);
    } catch (error) {
      console.error('메모 삭제 실패:', error);
      alert('메모 삭제에 실패했습니다.');
    }
  };

  const sortedMemos = [...app.memos].sort((a, b) => {
    const dateA = a.date?.toDate?.() || new Date(0);
    const dateB = b.date?.toDate?.() || new Date(0);
    return dateB.getTime() - dateA.getTime();
  });

  const processMemoFile = async (file: File, memoId: string) => {
    if (uploadingMemo === memoId) return;
    
    setUploadingMemo(memoId);
    try {
      const fileInfo = await uploadFile(app.id, `memos/${memoId}`, file);
      const memo = app.memos.find((m) => m.id === memoId);
      if (memo) {
        const currentFiles = memo.files || [];
        const updatedMemo = { ...memo, files: [...currentFiles, fileInfo] };
        const updatedMemos = app.memos.map((m) =>
          m.id === memoId ? updatedMemo : m
        );
        await updateApp(app.id, { memos: updatedMemos });
      }
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingMemo(null);
      if (memoFileInputRef.current) {
        memoFileInputRef.current.value = '';
      }
    }
  };

  const handleMemoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, memoId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processMemoFile(file, memoId);
  };

  const handleMemoDragOver = (e: React.DragEvent, memoId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (uploadingMemo !== memoId) {
      setDraggingMemo(memoId);
    }
  };

  const handleMemoDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingMemo(null);
  };

  const handleMemoDrop = async (e: React.DragEvent, memoId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingMemo(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      await processMemoFile(file, memoId);
    }
  };

  const handleDeleteMemoFile = async (memoId: string, fileInfo: { url: string; id: string }) => {
    if (!confirm('정말로 이 파일을 삭제하시겠습니까?')) return;

    try {
      await deleteFile(fileInfo.url);
      const memo = app.memos.find((m) => m.id === memoId);
      if (memo) {
        const updatedFiles = (memo.files || []).filter((f) => f.id !== fileInfo.id);
        const updatedMemo = { ...memo, files: updatedFiles };
        const updatedMemos = app.memos.map((m) =>
          m.id === memoId ? updatedMemo : m
        );
        await updateApp(app.id, { memos: updatedMemos });
      }
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">메모</h2>

      <form onSubmit={handleAddMemo} className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMemoContent}
            onChange={(e) => setNewMemoContent(e.target.value)}
            onPaste={(e) => {
              const pastedText = e.clipboardData.getData('text');
              if (pastedText) {
                setNewMemoContent((prev) => prev + pastedText);
                e.preventDefault();
              }
            }}
            placeholder="빠른 메모를 입력하세요..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            추가
          </button>
        </div>
      </form>

      {sortedMemos.length === 0 ? (
        <p className="text-gray-500">등록된 메모가 없습니다.</p>
      ) : (
        <div className="space-y-3">
          {sortedMemos.map((memo) => (
            <div
              key={memo.id}
              className="border border-gray-200 rounded-lg p-4 flex justify-between items-start"
            >
              <div className="flex-1">
                {editingMemoId === memo.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={12}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveEdit(memo.id)}
                        className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700"
                      >
                        저장
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="bg-gray-300 text-gray-700 px-4 py-1 rounded text-sm hover:bg-gray-400"
                      >
                        취소
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-gray-800 whitespace-pre-wrap">
                      {memo.content}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      {memo.date?.toDate?.().toLocaleString('ko-KR')}
                    </p>
                  </>
                )}
                {memo.files && memo.files.length > 0 && (
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      첨부 파일
                    </label>
                    <div className="space-y-2">
                      {memo.files.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-200"
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <span className="text-gray-800 flex items-center gap-2 text-sm">
                              <svg
                                className="w-4 h-4"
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
                              <span className="text-xs text-gray-500">
                                {(file.size / 1024).toFixed(2)} KB
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-xs px-2 py-1 rounded hover:bg-blue-50"
                            >
                              읽기
                            </a>
                            <a
                              href={file.url}
                              download={file.name}
                              className="text-green-600 hover:text-green-800 text-xs px-2 py-1 rounded hover:bg-green-50"
                            >
                              다운로드
                            </a>
                            <button
                              onClick={() => handleDeleteMemoFile(memo.id, file)}
                              className="text-red-600 hover:text-red-800 text-xs"
                            >
                              삭제
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="mt-2">
                  <input
                    ref={memoFileInputRef}
                    type="file"
                    onChange={(e) => handleMemoFileSelect(e, memo.id)}
                    className="hidden"
                    id={`memo-file-upload-${memo.id}`}
                  />
                  <div
                    onDragOver={(e) => handleMemoDragOver(e, memo.id)}
                    onDragLeave={handleMemoDragLeave}
                    onDrop={(e) => handleMemoDrop(e, memo.id)}
                    className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
                      draggingMemo === memo.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300 bg-gray-50'
                    } ${uploadingMemo === memo.id ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    <p className="text-xs text-gray-600 mb-1">
                      파일을 여기에 드래그 앤 드롭하거나
                    </p>
                    <label
                      htmlFor={`memo-file-upload-${memo.id}`}
                      className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
                    >
                      클릭하여 파일 선택
                    </label>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 ml-4">
                {editingMemoId !== memo.id && (
                  <>
                    <button
                      onClick={() => handleStartEdit(memo.id, memo.content)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      편집
                    </button>
                    <button
                      onClick={() => handleDeleteMemo(memo.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      삭제
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
