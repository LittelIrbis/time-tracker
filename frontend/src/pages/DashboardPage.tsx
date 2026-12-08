import { useQuery } from '@tanstack/react-query';
import { getProjects } from '../shared/api/projects';
import { Layout } from '../app/Layout';
import { TimerPanel } from '../features/timer/TimerPanel';
import { StatsCard } from '../features/stats/StatsCard';
import { RecordsList } from '../features/tasks/RecordsList';
import { TasksToDo } from '../features/tasks/TasksToDo';

export function DashboardPage() {
  // Загружаем проекты на уровне страницы, чтобы передать их в TimerPanel для цветов
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  return (
    <Layout title="Timer">
      <div style={{ 
        display: 'grid', 
        height: '100%', // Занимает всю доступную высоту Layout
        gridTemplateColumns: '350px 1fr',
        gap: '2rem',
        overflow: 'hidden',
      }}>
        
        {/* ЛЕВАЯ КОЛОНКА */}
        <div style={{ 
          display: 'flex',
          flexDirection: 'column', 
          gap: '2rem',
          height: '100%',
          minHeight: 0
        }}>
          {/* Передаем проекты в таймер */}
          <TimerPanel projects={projects} />
          <TasksToDo />
        </div>

        {/* ПРАВАЯ КОЛОНКА */}
        <div style={{ 
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          height: '100%',       
          minHeight: 0,         
          overflow: 'hidden'
        }}>
          {/* Блок статистики */}
          <div style={{ width: '100%', flexShrink: 0 }}>
            <StatsCard />
          </div>

          {/* Блок записей */}
          <div style={{ flex: 1, minHeight: 0, width: '100%' }}>
            <RecordsList />
          </div>
        </div>

      </div>
    </Layout>
  );
}

export default DashboardPage;