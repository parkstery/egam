import { useState, useRef } from 'react';
import { App, Issue } from '../../types';
import {
  addIssue,
  updateIssue,
  deleteIssue,
  updateApp,
} from '../../services/appService';
import { uploadFile, deleteFile } from '../../services/imageService';

interface TroubleshootingSectionProps {
  app: App;
}

export const TroubleshootingSection = ({ app }: TroubleshootingSectionProps) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIssueId, setEditingIssueId] = useState<string | null>(null);
  const [editingIssue, setEditingIssue] = useState<{
    title: string;
    description: string;
    solution: string;
  } | null>(null);
  const [newIssue, setNewIssue] = useState({
    title: '',
    description: '',
    solution: '',
    status: 'open' as 'open' | 'resolved',
  });
  const [uploadingIssue, setUploadingIssue] = useState<string | null>(null);
  const [draggingIssue, setDraggingIssue] = useState<string | null>(null);
  const [uploadSuccessIssue, setUploadSuccessIssue] = useState<string | null>(null);
  const issueFileInputRef = useRef<HTMLInputElement>(null);

  const handleAddIssue = async () => {
    if (!newIssue.title.trim()) return;

    try {
      await addIssue(app.id, newIssue);
      setNewIssue({ title: '', description: '', solution: '', status: 'open' });
      setShowAddModal(false);
    } catch (error) {
      console.error('이슈 추가 실패:', error);
      alert('이슈 추가에 실패했습니다.');
    }
  };

  const handleStartEdit = (issue: Issue) => {
    setEditingIssueId(issue.id);
    setEditingIssue({
      title: issue.title,
      description: issue.description,
      solution: issue.solution || '',
    });
  };

  const handleUpdateIssue = async (issueId: string) => {
    if (!editingIssue) return;

    try {
      await updateIssue(app.id, issueId, editingIssue);
      setEditingIssueId(null);
      setEditingIssue(null);
    } catch (error) {
      console.error('이슈 업데이트 실패:', error);
      alert('이슈 업데이트에 실패했습니다.');
    }
  };

  const handleCancelEdit = () => {
    setEditingIssueId(null);
    setEditingIssue(null);
  };

  const handleDeleteIssue = async (issueId: string) => {
    if (!confirm('정말로 이 이슈를 삭제하시겠습니까?')) return;

    try {
      await deleteIssue(app.id, issueId);
    } catch (error) {
      console.error('이슈 삭제 실패:', error);
      alert('이슈 삭제에 실패했습니다.');
    }
  };

  const toggleIssueStatus = async (issue: Issue) => {
    try {
      await updateIssue(app.id, issue.id, {
        status: issue.status === 'open' ? 'resolved' : 'open',
      });
    } catch (error) {
      console.error('이슈 상태 업데이트 실패:', error);
      alert('이슈 상태 업데이트에 실패했습니다.');
    }
  };

  const processIssueFile = async (file: File, issueId: string) => {
    if (uploadingIssue === issueId) return;
    
    setUploadingIssue(issueId);
    try {
      const fileInfo = await uploadFile(app.id, `troubleshooting/${issueId}`, file);
      const issue = app.troubleshooting.find((i) => i.id === issueId);
      if (issue) {
        const currentFiles = issue.files || [];
        const updatedIssue = { ...issue, files: [...currentFiles, fileInfo] };
        const updatedIssues = app.troubleshooting.map((i) =>
          i.id === issueId ? updatedIssue : i
        );
        await updateApp(app.id, { troubleshooting: updatedIssues });
        setUploadSuccessIssue(issueId);
        setTimeout(() => setUploadSuccessIssue(null), 2000);
      }
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingIssue(null);
      if (issueFileInputRef.current) {
        issueFileInputRef.current.value = '';
      }
    }
  };

  const handleIssueFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, issueId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processIssueFile(file, issueId);
  };

  const handleIssueDragOver = (e: React.DragEvent, issueId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (uploadingIssue !== issueId) {
      setDraggingIssue(issueId);
    }
  };

  const handleIssueDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingIssue(null);
  };

  const handleIssueDrop = async (e: React.DragEvent, issueId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingIssue(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      await processIssueFile(file, issueId);
    }
  };

  const handleDeleteIssueFile = async (issueId: string, fileInfo: { url: string; id: string }) => {
    if (!confirm('정말로 이 파일을 삭제하시겠습니까?')) return;

    try {
      await deleteFile(fileInfo.url);
      const issue = app.troubleshooting.find((i) => i.id === issueId);
      if (issue) {
        const updatedFiles = (issue.files || []).filter((f) => f.id !== fileInfo.id);
        const updatedIssue = { ...issue, files: updatedFiles };
        const updatedIssues = app.troubleshooting.map((i) =>
          i.id === issueId ? updatedIssue : i
        );
        await updateApp(app.id, { troubleshooting: updatedIssues });
      }
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  const sortedIssues = [...app.troubleshooting].sort((a, b) => {
    const dateA = a.date?.toDate?.() || new Date(0);
    const dateB = b.date?.toDate?.() || new Date(0);
    return dateB.getTime() - dateA.getTime();
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">트러블슈팅</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          + 이슈 추가
        </button>
      </div>

      {sortedIssues.length === 0 ? (
        <p className="text-gray-500">등록된 이슈가 없습니다.</p>
      ) : (
        <div className="space-y-4">
          {sortedIssues.map((issue) => (
            <div
              key={issue.id}
              className={`border rounded-lg p-4 ${
                issue.status === 'resolved'
                  ? 'bg-green-50 border-green-200'
                  : 'bg-white border-gray-200'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {issue.title}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        issue.status === 'open'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {issue.status === 'open' ? '미해결' : '해결됨'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-3">
                    {issue.date?.toDate?.().toLocaleString('ko-KR')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleIssueStatus(issue)}
                    className={`text-sm px-3 py-1 rounded ${
                      issue.status === 'open'
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                    }`}
                  >
                    {issue.status === 'open' ? '해결됨으로 표시' : '미해결로 표시'}
                  </button>
                  <button
                    onClick={() => handleStartEdit(issue)}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    편집
                  </button>
                  <button
                    onClick={() => handleDeleteIssue(issue.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    삭제
                  </button>
                </div>
              </div>

              {editingIssueId === issue.id && editingIssue ? (
                <div className="space-y-3 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      제목
                    </label>
                    <input
                      type="text"
                      value={editingIssue.title}
                      onChange={(e) =>
                        setEditingIssue({ ...editingIssue, title: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      설명
                    </label>
                    <textarea
                      value={editingIssue.description}
                      onChange={(e) =>
                        setEditingIssue({
                          ...editingIssue,
                          description: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      해결 방법
                    </label>
                    <textarea
                      value={editingIssue.solution}
                      onChange={(e) =>
                        setEditingIssue({ ...editingIssue, solution: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                      placeholder="해결 방법을 입력하세요..."
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleUpdateIssue(issue.id)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                    >
                      저장
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
                    >
                      취소
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      설명
                    </label>
                    <p className="text-gray-800 whitespace-pre-wrap">
                      {issue.description}
                    </p>
                  </div>
                  {issue.solution && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        해결 방법
                      </label>
                      <p className="text-gray-800 whitespace-pre-wrap bg-green-50 p-3 rounded border border-green-200">
                        {issue.solution}
                      </p>
                    </div>
                  )}
                  {issue.files && issue.files.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        첨부 파일
                      </label>
                      <div className="space-y-2">
                        {issue.files.map((file) => (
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
                                onClick={() => handleDeleteIssueFile(issue.id, file)}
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
                      {uploadSuccessIssue === issue.id && (
                        <span className="text-xs text-green-600 font-medium">
                          파일이 업로드 되었습니다
                        </span>
                      )}
                    </div>
                    <input
                      ref={issueFileInputRef}
                      type="file"
                      onChange={(e) => handleIssueFileSelect(e, issue.id)}
                      className="hidden"
                      id={`issue-file-upload-${issue.id}`}
                    />
                    <div
                      onDragOver={(e) => handleIssueDragOver(e, issue.id)}
                      onDragLeave={handleIssueDragLeave}
                      onDrop={(e) => handleIssueDrop(e, issue.id)}
                      className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
                        draggingIssue === issue.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 bg-gray-50'
                      } ${uploadingIssue === issue.id ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                      <p className="text-xs text-gray-600 mb-1">
                        파일을 여기에 드래그 앤 드롭하거나
                      </p>
                      <label
                        htmlFor={`issue-file-upload-${issue.id}`}
                        className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
                      >
                        클릭하여 파일 선택
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">새 이슈 추가</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  제목 *
                </label>
                <input
                  type="text"
                  value={newIssue.title}
                  onChange={(e) =>
                    setNewIssue({ ...newIssue, title: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="이슈 제목"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  설명
                </label>
                <textarea
                  value={newIssue.description}
                  onChange={(e) =>
                    setNewIssue({ ...newIssue, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                  placeholder="이슈에 대한 설명을 입력하세요..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  해결 방법
                </label>
                <textarea
                  value={newIssue.solution}
                  onChange={(e) =>
                    setNewIssue({ ...newIssue, solution: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                  placeholder="해결 방법을 입력하세요..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  상태
                </label>
                <select
                  value={newIssue.status}
                  onChange={(e) =>
                    setNewIssue({
                      ...newIssue,
                      status: e.target.value as 'open' | 'resolved',
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="open">미해결</option>
                  <option value="resolved">해결됨</option>
                </select>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleAddIssue}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  추가
                </button>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setNewIssue({
                      title: '',
                      description: '',
                      solution: '',
                      status: 'open',
                    });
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
