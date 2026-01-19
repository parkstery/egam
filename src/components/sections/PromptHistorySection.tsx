import { useState, useMemo, useRef } from 'react';
import { App, Prompt } from '../../types';
import {
  addPrompt,
  updatePrompt,
  deletePrompt,
  updateApp,
} from '../../services/appService';
import { uploadFile, deleteFile } from '../../services/imageService';

interface PromptHistorySectionProps {
  app: App;
}

export const PromptHistorySection = ({ app }: PromptHistorySectionProps) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<{ prompt: string; response: string; tags: string[] } | null>(null);
  const [editingTagInput, setEditingTagInput] = useState('');
  const [newPrompt, setNewPrompt] = useState({
    prompt: '',
    response: '',
    tags: [] as string[],
  });
  const [tagInput, setTagInput] = useState('');
  const [uploadingPrompt, setUploadingPrompt] = useState<string | null>(null);
  const [draggingPrompt, setDraggingPrompt] = useState<string | null>(null);
  const [uploadSuccessPrompt, setUploadSuccessPrompt] = useState<string | null>(null);
  const promptFileInputRef = useRef<HTMLInputElement>(null);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    app.promptHistory.forEach((p) => {
      p.tags?.forEach((tag) => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [app.promptHistory]);

  const filteredPrompts = useMemo(() => {
    return app.promptHistory.filter((p) => {
      const matchesSearch =
        p.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.response?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTag = !selectedTag || p.tags?.includes(selectedTag);
      return matchesSearch && matchesTag;
    });
  }, [app.promptHistory, searchQuery, selectedTag]);

  const handleAddPrompt = async () => {
    if (!newPrompt.prompt.trim()) return;

    try {
      await addPrompt(app.id, newPrompt);
      setNewPrompt({ prompt: '', response: '', tags: [] });
      setShowAddModal(false);
    } catch (error) {
      console.error('프롬프트 추가 실패:', error);
      alert('프롬프트 추가에 실패했습니다.');
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !newPrompt.tags.includes(tagInput.trim())) {
      setNewPrompt({
        ...newPrompt,
        tags: [...newPrompt.tags, tagInput.trim()],
      });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setNewPrompt({
      ...newPrompt,
      tags: newPrompt.tags.filter((t) => t !== tag),
    });
  };

  const handleStartEdit = (prompt: Prompt) => {
    setEditingPromptId(prompt.id);
    setEditingPrompt({
      prompt: prompt.prompt,
      response: prompt.response || '',
      tags: prompt.tags || [],
    });
    setEditingTagInput('');
  };

  const handleCancelEdit = () => {
    setEditingPromptId(null);
    setEditingPrompt(null);
    setEditingTagInput('');
  };

  const handleSaveEdit = async (promptId: string) => {
    if (!editingPrompt) return;

    try {
      await updatePrompt(app.id, promptId, editingPrompt);
      setEditingPromptId(null);
      setEditingPrompt(null);
      setEditingTagInput('');
    } catch (error) {
      console.error('프롬프트 수정 실패:', error);
      alert('프롬프트 수정에 실패했습니다.');
    }
  };

  const handleAddEditingTag = () => {
    if (editingTagInput.trim() && editingPrompt && !editingPrompt.tags.includes(editingTagInput.trim())) {
      setEditingPrompt({
        ...editingPrompt,
        tags: [...editingPrompt.tags, editingTagInput.trim()],
      });
      setEditingTagInput('');
    }
  };

  const handleRemoveEditingTag = (tag: string) => {
    if (editingPrompt) {
      setEditingPrompt({
        ...editingPrompt,
        tags: editingPrompt.tags.filter((t) => t !== tag),
      });
    }
  };

  const handleDeletePrompt = async (promptId: string) => {
    if (!confirm('정말로 이 프롬프트를 삭제하시겠습니까?')) return;

    try {
      await deletePrompt(app.id, promptId);
    } catch (error) {
      console.error('프롬프트 삭제 실패:', error);
      alert('프롬프트 삭제에 실패했습니다.');
    }
  };

  const processPromptFile = async (file: File, promptId: string) => {
    if (uploadingPrompt === promptId) return;
    
    setUploadingPrompt(promptId);
    try {
      const fileInfo = await uploadFile(app.id, `prompts/${promptId}`, file);
      const prompt = app.promptHistory.find((p) => p.id === promptId);
      if (prompt) {
        const currentFiles = prompt.files || [];
        const updatedPrompt = { ...prompt, files: [...currentFiles, fileInfo] };
        const updatedPrompts = app.promptHistory.map((p) =>
          p.id === promptId ? updatedPrompt : p
        );
        await updateApp(app.id, { promptHistory: updatedPrompts });
        setUploadSuccessPrompt(promptId);
        setTimeout(() => setUploadSuccessPrompt(null), 2000);
      }
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingPrompt(null);
      if (promptFileInputRef.current) {
        promptFileInputRef.current.value = '';
      }
    }
  };

  const handlePromptFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, promptId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processPromptFile(file, promptId);
  };

  const handlePromptDragOver = (e: React.DragEvent, promptId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (uploadingPrompt !== promptId) {
      setDraggingPrompt(promptId);
    }
  };

  const handlePromptDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingPrompt(null);
  };

  const handlePromptDrop = async (e: React.DragEvent, promptId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingPrompt(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      await processPromptFile(file, promptId);
    }
  };

  const handleDeletePromptFile = async (promptId: string, fileInfo: { url: string; id: string }) => {
    if (!confirm('정말로 이 파일을 삭제하시겠습니까?')) return;

    try {
      await deleteFile(fileInfo.url);
      const prompt = app.promptHistory.find((p) => p.id === promptId);
      if (prompt) {
        const updatedFiles = (prompt.files || []).filter((f) => f.id !== fileInfo.id);
        const updatedPrompt = { ...prompt, files: updatedFiles };
        const updatedPrompts = app.promptHistory.map((p) =>
          p.id === promptId ? updatedPrompt : p
        );
        await updateApp(app.id, { promptHistory: updatedPrompts });
      }
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">프롬프트</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          + 프롬프트 추가
        </button>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <input
          type="text"
          placeholder="프롬프트 검색..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={selectedTag || ''}
          onChange={(e) => setSelectedTag(e.target.value || null)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">전체 태그</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>

      {filteredPrompts.length === 0 ? (
        <p className="text-gray-500">
          {app.promptHistory.length === 0
            ? '등록된 프롬프트가 없습니다.'
            : '검색 결과가 없습니다.'}
        </p>
      ) : (
        <div className="space-y-4">
          {filteredPrompts.map((prompt) => (
            <div
              key={prompt.id}
              className="border border-gray-200 rounded-lg p-4"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <p className="text-sm text-gray-500 mb-1">
                    {prompt.date?.toDate?.().toLocaleString('ko-KR')}
                  </p>
                  {editingPromptId === prompt.id && editingPrompt ? (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {editingPrompt.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full flex items-center gap-1"
                        >
                          {tag}
                          <button
                            onClick={() => handleRemoveEditingTag(tag)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={editingTagInput}
                          onChange={(e) => setEditingTagInput(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddEditingTag();
                            }
                          }}
                          className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="태그 추가"
                        />
                        <button
                          onClick={handleAddEditingTag}
                          className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs hover:bg-gray-300"
                        >
                          추가
                        </button>
                      </div>
                    </div>
                  ) : (
                    prompt.tags && prompt.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {prompt.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )
                  )}
                </div>
                <div className="flex gap-2">
                  {editingPromptId === prompt.id ? (
                    <>
                      <button
                        onClick={() => handleSaveEdit(prompt.id)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        저장
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="text-gray-600 hover:text-gray-800 text-sm"
                      >
                        취소
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleStartEdit(prompt)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        편집
                      </button>
                      <button
                        onClick={() => handleDeletePrompt(prompt.id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        삭제
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                {editingPromptId === prompt.id && editingPrompt ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        프롬프트
                      </label>
                      <textarea
                        value={editingPrompt.prompt}
                        onChange={(e) =>
                          setEditingPrompt({ ...editingPrompt, prompt: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows={5}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        응답
                      </label>
                      <textarea
                        value={editingPrompt.response}
                        onChange={(e) =>
                          setEditingPrompt({ ...editingPrompt, response: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows={5}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        프롬프트
                      </label>
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <p className="whitespace-pre-wrap text-gray-800">
                          {prompt.prompt}
                        </p>
                      </div>
                    </div>
                    {prompt.response && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          응답
                        </label>
                        <div className="bg-gray-50 p-3 rounded border border-gray-200">
                          <p className="whitespace-pre-wrap text-gray-800">
                            {prompt.response}
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                )}
                {prompt.files && prompt.files.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      첨부 파일
                    </label>
                    <div className="space-y-2">
                      {prompt.files.map((file) => (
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
                              onClick={() => handleDeletePromptFile(prompt.id, file)}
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
                  <div className="flex items-center gap-2 mb-1">
                    {uploadSuccessPrompt === prompt.id && (
                      <span className="text-xs text-green-600 font-medium">
                        파일이 업로드 되었습니다
                      </span>
                    )}
                  </div>
                  <input
                    ref={promptFileInputRef}
                    type="file"
                    onChange={(e) => handlePromptFileSelect(e, prompt.id)}
                    className="hidden"
                    id={`prompt-file-upload-${prompt.id}`}
                  />
                  <div
                    onDragOver={(e) => handlePromptDragOver(e, prompt.id)}
                    onDragLeave={handlePromptDragLeave}
                    onDrop={(e) => handlePromptDrop(e, prompt.id)}
                    className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
                      draggingPrompt === prompt.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300 bg-gray-50'
                    } ${uploadingPrompt === prompt.id ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    <p className="text-xs text-gray-600 mb-1">
                      파일을 여기에 드래그 앤 드롭하거나
                    </p>
                    <label
                      htmlFor={`prompt-file-upload-${prompt.id}`}
                      className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
                    >
                      클릭하여 파일 선택
                    </label>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">새 프롬프트 추가</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  프롬프트 *
                </label>
                <textarea
                  value={newPrompt.prompt}
                  onChange={(e) =>
                    setNewPrompt({ ...newPrompt, prompt: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={5}
                  placeholder="프롬프트를 입력하세요..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  응답
                </label>
                <textarea
                  value={newPrompt.response}
                  onChange={(e) =>
                    setNewPrompt({ ...newPrompt, response: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={5}
                  placeholder="응답을 입력하세요..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  태그
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="태그 입력 후 Enter"
                  />
                  <button
                    onClick={handleAddTag}
                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
                  >
                    추가
                  </button>
                </div>
                {newPrompt.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {newPrompt.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full flex items-center gap-1"
                      >
                        {tag}
                        <button
                          onClick={() => handleRemoveTag(tag)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleAddPrompt}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  추가
                </button>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setNewPrompt({ prompt: '', response: '', tags: [] });
                    setTagInput('');
                  }}
                  className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
                >
                  취소
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
