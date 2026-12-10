import { useQuery } from '@tanstack/react-query';

import { getProjects } from '../shared/api/projects';
import { Layout } from '../app/Layout';

import { TimerPanel } from '../features/timer/TimerPanel';
import { StatsCard } from '../features/stats/StatsCard';
import { RecordsList } from '../features/tasks/RecordsList';
import { TasksToDo } from '../features/tasks/TasksToDo';

export function DashboardPage() {
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  return (
    <Layout title="Timer">
      <div style={{ 
        display: 'grid', 
        height: '100%',
        gridTemplateColumns: '350px 1fr',
        gap: '2rem',
        overflow: 'hidden',
      }}>
        
        {/* левая колонка ============================================================ */}
        <div style={{ 
          display: 'flex',
          flexDirection: 'column', 
          gap: '2rem',
          height: '100%',
          minHeight: 0
        }}>
          <TimerPanel projects={projects} />
          <TasksToDo />
        </div>

        {/* правая колонка ============================================================ */}
        <div style={{ 
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          height: '100%',       
          minHeight: 0,         
          overflow: 'hidden'
        }}>
          
          <div style={{ width: '100%', flexShrink: 0 }}>
            <StatsCard />
          </div>

          <div style={{ flex: 1, minHeight: 0, width: '100%' }}>
            <RecordsList />
          </div>

        </div>
      </div>

    </Layout>
  );
}

export default DashboardPage;
