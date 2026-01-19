import { useState, useEffect, useRef } from 'react';
import { App, Report } from '../../types';
import {
  addProgressReport,
  updateProgressReport,
  deleteProgressReport,
  updateApp,
} from '../../services/appService';
import { MarkdownEditor } from '../MarkdownEditor';
import ReactMarkdown from 'react-markdown';
import { uploadFile, deleteFile } from '../../services/imageService';

interface ReportsSectionProps {
  app: App;
}

export const ReportsSection = ({ app }: ReportsSectionProps) => {
  const [showAddReport, setShowAddReport] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [editingReport, setEditingReport] = useState<{ title: string; content: string } | null>(null);
  const [newReport, setNewReport] = useState({ title: '', content: '' });
  const [completionReport, setCompletionReport] = useState(
    app.completionReport || ''
  );
  const [isSavingCompletion, setIsSavingCompletion] = useState(false);
  const [isEditingCompletion, setIsEditingCompletion] = useState(false);
  const [uploadingReport, setUploadingReport] = useState<string | null>(null);
  const [uploadingCompletion, setUploadingCompletion] = useState(false);
  const [draggingReport, setDraggingReport] = useState<string | null>(null);
  const [isDraggingCompletion, setIsDraggingCompletion] = useState(false);
  const [uploadSuccessReport, setUploadSuccessReport] = useState<string | null>(null);
  const [uploadSuccessCompletion, setUploadSuccessCompletion] = useState(false);
  const reportFileInputRef = useRef<HTMLInputElement>(null);
  const completionFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCompletionReport(app.completionReport || '');
  }, [app.completionReport]);

  const handleAddReport = async () => {
    if (!newReport.title.trim()) return;

    try {
      await addProgressReport(app.id, newReport);
      setNewReport({ title: '', content: '' });
      setShowAddReport(false);
    } catch (error) {
      console.error('보고서 추가 실패:', error);
      alert('보고서 추가에 실패했습니다.');
    }
  };

  const handleStartEdit = (report: Report) => {
    setEditingReportId(report.id);
    setEditingReport({ title: report.title, content: report.content });
  };

  const handleUpdateReport = async (reportId: string) => {
    if (!editingReport) return;

    try {
      await updateProgressReport(app.id, reportId, editingReport);
      setEditingReportId(null);
      setEditingReport(null);
    } catch (error) {
      console.error('보고서 업데이트 실패:', error);
      alert('보고서 업데이트에 실패했습니다.');
    }
  };

  const handleCancelEdit = () => {
    setEditingReportId(null);
    setEditingReport(null);
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('정말로 이 보고서를 삭제하시겠습니까?')) return;

    try {
      await deleteProgressReport(app.id, reportId);
    } catch (error) {
      console.error('보고서 삭제 실패:', error);
      alert('보고서 삭제에 실패했습니다.');
    }
  };

  const handleSaveCompletionReport = async () => {
    setIsSavingCompletion(true);
    try {
      await updateApp(app.id, { completionReport });
      setIsSavingCompletion(false);
      setIsEditingCompletion(false);
    } catch (error) {
      console.error('완료보고서 저장 실패:', error);
      alert('저장에 실패했습니다.');
      setIsSavingCompletion(false);
    }
  };

  const processReportFile = async (file: File, reportId: string) => {
    if (uploadingReport === reportId) return;
    
    setUploadingReport(reportId);
    try {
      const fileInfo = await uploadFile(app.id, `reports/${reportId}`, file);
      const report = app.progressReports.find((r) => r.id === reportId);
      if (report) {
        const currentFiles = report.files || [];
        const updatedReport = { ...report, files: [...currentFiles, fileInfo] };
        const updatedReports = app.progressReports.map((r) =>
          r.id === reportId ? updatedReport : r
        );
        await updateApp(app.id, { progressReports: updatedReports });
        setUploadSuccessReport(reportId);
        setTimeout(() => setUploadSuccessReport(null), 2000);
      }
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingReport(null);
      if (reportFileInputRef.current) {
        reportFileInputRef.current.value = '';
      }
    }
  };

  const handleReportFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, reportId?: string) => {
    const file = e.target.files?.[0];
    if (!file || !reportId) return;
    await processReportFile(file, reportId);
  };

  const handleReportDragOver = (e: React.DragEvent, reportId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (uploadingReport !== reportId) {
      setDraggingReport(reportId);
    }
  };

  const handleReportDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingReport(null);
  };

  const handleReportDrop = async (e: React.DragEvent, reportId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingReport(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      await processReportFile(file, reportId);
    }
  };

  const processCompletionFile = async (file: File) => {
    if (uploadingCompletion) return;
    
    setUploadingCompletion(true);
    try {
      const fileInfo = await uploadFile(app.id, 'completionReport', file);
      const currentFiles = app.completionReportFiles || [];
      await updateApp(app.id, {
        completionReportFiles: [...currentFiles, fileInfo],
      });
      setUploadSuccessCompletion(true);
      setTimeout(() => setUploadSuccessCompletion(false), 2000);
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingCompletion(false);
      if (completionFileInputRef.current) {
        completionFileInputRef.current.value = '';
      }
    }
  };

  const handleCompletionFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processCompletionFile(file);
  };

  const handleCompletionDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!uploadingCompletion) {
      setIsDraggingCompletion(true);
    }
  };

  const handleCompletionDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingCompletion(false);
  };

  const handleCompletionDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingCompletion(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      await processCompletionFile(file);
    }
  };

  const handleDeleteReportFile = async (reportId: string, fileInfo: { url: string; id: string }) => {
    if (!confirm('정말로 이 파일을 삭제하시겠습니까?')) return;

    try {
      await deleteFile(fileInfo.url);
      const report = app.progressReports.find((r) => r.id === reportId);
      if (report) {
        const updatedFiles = (report.files || []).filter((f) => f.id !== fileInfo.id);
        const updatedReport = { ...report, files: updatedFiles };
        const updatedReports = app.progressReports.map((r) =>
          r.id === reportId ? updatedReport : r
        );
        await updateApp(app.id, { progressReports: updatedReports });
      }
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  const handleDeleteCompletionFile = async (fileInfo: { url: string; id: string }) => {
    if (!confirm('정말로 이 파일을 삭제하시겠습니까?')) return;

    try {
      await deleteFile(fileInfo.url);
      const updatedFiles = (app.completionReportFiles || []).filter(
        (f) => f.id !== fileInfo.id
      );
      await updateApp(app.id, { completionReportFiles: updatedFiles });
    } catch (error) {
      console.error('파일 삭제 실패:', error);
      alert('파일 삭제에 실패했습니다.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">중간보고서</h2>
          <button
            onClick={() => setShowAddReport(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            + 보고서 추가
          </button>
        </div>

        {app.progressReports.length === 0 ? (
          <p className="text-gray-500">등록된 중간보고서가 없습니다.</p>
        ) : (
          <div className="space-y-4">
            {app.progressReports.map((report) => (
              <div
                key={report.id}
                className="border border-gray-200 rounded-lg p-4"
              >
                {editingReportId === report.id && editingReport ? (
                  <div className="space-y-4">
                    <input
                      type="text"
                      value={editingReport.title}
                      onChange={(e) =>
                        setEditingReport({ ...editingReport, title: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <MarkdownEditor
                      value={editingReport.content}
                      onChange={(value) =>
                        setEditingReport({ ...editingReport, content: value })
                      }
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleUpdateReport(report.id)}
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
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-semibold text-gray-800">
                        {report.title}
                      </h3>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleStartEdit(report)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          편집
                        </button>
                        <button
                          onClick={() => handleDeleteReport(report.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 mb-2">
                      {report.date?.toDate?.().toLocaleDateString('ko-KR')}
                    </p>
                    <div className="prose max-w-none border border-gray-200 rounded-lg p-4 bg-gray-50">
                      <ReactMarkdown>{report.content || '내용이 없습니다.'}</ReactMarkdown>
                    </div>
                    {report.files && report.files.length > 0 && (
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          첨부 파일
                        </label>
                        <div className="space-y-2">
                          {report.files.map((file) => (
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
                                  onClick={() => handleDeleteReportFile(report.id, file)}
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
                        {uploadSuccessReport === report.id && (
                          <span className="text-xs text-green-600 font-medium">
                            파일이 업로드 되었습니다
                          </span>
                        )}
                      </div>
                      <input
                        ref={reportFileInputRef}
                        type="file"
                        onChange={(e) => handleReportFileSelect(e, report.id)}
                        className="hidden"
                        id={`report-file-upload-${report.id}`}
                      />
                      <div
                        onDragOver={(e) => handleReportDragOver(e, report.id)}
                        onDragLeave={handleReportDragLeave}
                        onDrop={(e) => handleReportDrop(e, report.id)}
                        className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
                          draggingReport === report.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-300 bg-gray-50'
                        } ${uploadingReport === report.id ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        <p className="text-xs text-gray-600 mb-1">
                          파일을 여기에 드래그 앤 드롭하거나
                        </p>
                        <label
                          htmlFor={`report-file-upload-${report.id}`}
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
      </div>

      <div className="border-t pt-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">완료보고서</h2>
          {!isEditingCompletion && (
            <button
              onClick={() => setIsEditingCompletion(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              편집
            </button>
          )}
        </div>
        {isEditingCompletion ? (
          <>
            <MarkdownEditor
              value={completionReport}
              onChange={setCompletionReport}
              placeholder="완료보고서를 마크다운으로 작성하세요..."
            />
            <div className="mt-4 flex items-center gap-3">
              <div className="flex gap-3 flex-1">
                <button
                  onClick={handleSaveCompletionReport}
                  disabled={isSavingCompletion}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {isSavingCompletion ? '저장 중...' : '저장'}
                </button>
                <button
                  onClick={() => {
                    setCompletionReport(app.completionReport || '');
                    setIsEditingCompletion(false);
                  }}
                  className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  취소
                </button>
              </div>
              <div className="w-1/4">
                <div className="flex items-center gap-2 mb-1">
                  {uploadSuccessCompletion && (
                    <span className="text-xs text-green-600 font-medium">
                      파일이 업로드 되었습니다
                    </span>
                  )}
                </div>
                <input
                  ref={completionFileInputRef}
                  type="file"
                  onChange={handleCompletionFileSelect}
                  className="hidden"
                  id="completion-file-upload"
                />
                <div
                  onDragOver={handleCompletionDragOver}
                  onDragLeave={handleCompletionDragLeave}
                  onDrop={handleCompletionDrop}
                  className={`border-2 border-dashed rounded-lg p-2 text-center transition-colors ${
                    isDraggingCompletion
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 bg-gray-50'
                  } ${uploadingCompletion ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <p className="text-xs text-gray-600 mb-1">
                    파일 드래그 앤 드롭
                  </p>
                  <label
                    htmlFor="completion-file-upload"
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
            {completionReport ? (
              <div className="whitespace-pre-wrap text-gray-800">{completionReport}</div>
            ) : (
              <p className="text-gray-500">완료보고서 내용이 없습니다.</p>
            )}
          </div>
        )}
        {!isEditingCompletion && (
          <div className="mt-6">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">
                첨부 파일
              </label>
              <div className="flex items-center gap-2">
                {uploadSuccessCompletion && (
                  <span className="text-sm text-green-600 font-medium">
                    파일이 업로드 되었습니다
                  </span>
                )}
                <input
                  ref={completionFileInputRef}
                  type="file"
                  onChange={handleCompletionFileSelect}
                  className="hidden"
                  id="completion-file-upload"
                />
                <label
                  htmlFor="completion-file-upload"
                  className={`inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer text-sm ${
                    uploadingCompletion ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {uploadingCompletion ? '업로드 중...' : '+ 파일 업로드'}
                </label>
              </div>
            </div>
            <div
              onDragOver={handleCompletionDragOver}
              onDragLeave={handleCompletionDragLeave}
              onDrop={handleCompletionDrop}
              className={`border-2 border-dashed rounded-lg p-3 text-center transition-colors ${
                isDraggingCompletion
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 bg-gray-50'
              } ${uploadingCompletion ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <p className="text-xs text-gray-600 mb-1">
                파일을 여기에 드래그 앤 드롭하거나
              </p>
              <label
                htmlFor="completion-file-upload"
                className="text-blue-600 hover:text-blue-800 cursor-pointer text-xs font-medium"
              >
                클릭하여 파일 선택
              </label>
            </div>
            {app.completionReportFiles && app.completionReportFiles.length > 0 ? (
              <div className="space-y-2 mt-4">
                {app.completionReportFiles.map((file) => (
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
                        onClick={() => handleDeleteCompletionFile(file)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm mt-4">첨부된 파일이 없습니다.</p>
            )}
          </div>
        )}
      </div>

      {showAddReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">새 중간보고서</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  제목 *
                </label>
                <input
                  type="text"
                  value={newReport.title}
                  onChange={(e) =>
                    setNewReport({ ...newReport, title: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="보고서 제목"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  내용
                </label>
                <MarkdownEditor
                  value={newReport.content}
                  onChange={(value) =>
                    setNewReport({ ...newReport, content: value })
                  }
                  placeholder="보고서 내용을 마크다운으로 작성하세요..."
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleAddReport}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  추가
                </button>
                <button
                  onClick={() => {
                    setShowAddReport(false);
                    setNewReport({ title: '', content: '' });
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
