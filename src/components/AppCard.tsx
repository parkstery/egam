import { useNavigate } from 'react-router-dom';
import { App } from '../types';

interface AppCardProps {
  app: App;
}

const statusColors = {
  planning: 'bg-yellow-100 text-yellow-800',
  developing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
};

const statusLabels = {
  planning: '기획 중',
  developing: '개발 중',
  completed: '완료',
};

export const AppCard = ({ app }: AppCardProps) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/app/${app.id}`)}
      className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border border-gray-200"
    >
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-semibold text-gray-800">{app.name}</h3>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[app.status]}`}
        >
          {statusLabels[app.status]}
        </span>
      </div>
      <p className="text-gray-600 mb-4 line-clamp-2">{app.description}</p>
      <div className="flex justify-between items-center text-sm text-gray-500">
        <span>버전: {app.version}</span>
        <span>
          {app.updatedAt?.toDate?.().toLocaleDateString('ko-KR') ||
            new Date().toLocaleDateString('ko-KR')}
        </span>
      </div>
    </div>
  );
};
