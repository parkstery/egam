import { useState } from 'react';
import SimpleMDE from 'react-simplemde-editor';
import ReactMarkdown from 'react-markdown';
import 'easymde/dist/easymde.min.css';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const MarkdownEditor = ({
  value,
  onChange,
  placeholder = '마크다운으로 작성하세요...',
}: MarkdownEditorProps) => {
  const [isPreview, setIsPreview] = useState(false);

  return (
    <div>
      <div className="flex justify-end mb-2">
        <button
          onClick={() => setIsPreview(!isPreview)}
          className="px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
        >
          {isPreview ? '편집 모드' : '미리보기'}
        </button>
      </div>
      {isPreview ? (
        <div className="border border-gray-300 rounded-lg p-4 min-h-[400px] prose max-w-none">
          <ReactMarkdown>{value || placeholder}</ReactMarkdown>
        </div>
      ) : (
        <SimpleMDE
          value={value}
          onChange={onChange}
          options={{
            placeholder,
            spellChecker: false,
            toolbar: [
              'bold',
              'italic',
              'heading',
              '|',
              'quote',
              'unordered-list',
              'ordered-list',
              '|',
              'link',
              'image',
              '|',
              'preview',
              'side-by-side',
              'fullscreen',
              '|',
              'guide',
            ],
          }}
        />
      )}
    </div>
  );
};
