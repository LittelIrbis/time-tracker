import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProjects } from '../shared/api/projects';
import { getTasks } from '../shared/api/tasks'; // <--- ДОБАВИЛИ ИМПОРТ ЗАДАЧ
import { CreateProjectModal } from '../features/projects/CreateProjectModal';
import type { Project } from '../shared/types/api';
import { Layout } from '../app/Layout';
import { ProjectDetailsModal } from '../features/projects/ProjectDetailsModal';

export function ProjectsPage() {
  // Состояния для сортировки
  const [sortBy, setSortBy] = useState<'name' | 'created_at' | 'default_deadline'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Загружаем проекты
  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  });

  // Загружаем ВСЕ задачи (они нужны для подсчета статистики)
  const { data: allTasks = [], isLoading: isLoadingTasks } = useQuery({
    queryKey: ['tasks'],
    queryFn: getTasks,
  });

  const isLoading = isLoadingProjects || isLoadingTasks;

  // Логика сортировки
  const sortedProjects = useMemo(() => {
    const sorted = [...projects].sort((a, b) => {
      let valA, valB;
      if (sortBy === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else {
        valA = a[sortBy] ? new Date(a[sortBy]!).getTime() : 0;
        valB = b[sortBy] ? new Date(b[sortBy]!).getTime() : 0;
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [projects, sortBy, sortAsc]);

  return (
    <Layout title="Проекты">
      {isLoading ? (
        <p style={{ color: 'var(--color-text-main)' }}>Загрузка...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* ПАНЕЛЬ ФИЛЬТРОВ И СОРТИРОВКИ */}
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button
              onClick={() => setSortAsc(!sortAsc)}
              style={{
                background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)',
                color: 'var(--color-text-main)', padding: '0.5rem 1rem',
                borderRadius: '8px', cursor: 'pointer', fontSize: '1rem'
              }}
            >
              {sortAsc ? '↑' : '↓'}
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              style={{
                background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)',
                color: 'var(--color-text-main)', padding: '0.5rem 1rem',
                borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', outline: 'none'
              }}
            >
              <option value="name">По названию</option>
              <option value="created_at">По дате создания</option>
              <option value="default_deadline">По дедлайну</option>
            </select>
          </div>

          {/* СЕТКА КАРТОЧЕК */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: '1.5rem',
            alignItems: 'start'
          }}>
            
            {/* Карточка "Новый проект" */}
            <div style={{
              background: 'transparent',
              border: '2px dashed var(--color-accent-muted)',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '200px',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            onClick={() => setIsModalOpen(true)}
            >
              <h2 style={{ color: 'var(--color-text-main)', margin: '0 0 1rem 0', textAlign: 'center', fontSize: '1.2rem' }}>
                Новый<br/>проект
              </h2>
              <div style={{
                width: '40px', height: '40px',
                borderRadius: '8px',
                border: '2px solid var(--color-accent)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--color-accent)', fontSize: '1.5rem'
              }}>
                +
              </div>
            </div>

            {/* Рендер существующих проектов */}
            {sortedProjects.map(project => {
              // --- СЧИТАЕМ СТАТИСТИКУ ДЛЯ ЭТОГО ПРОЕКТА ---
              const projectTasks = allTasks.filter(t => t.project_id === project.id);
              const totalTasks = projectTasks.length;
              const completedTasks = projectTasks.filter(t => t.is_completed).length;
              const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

              return (
                <div 
                  key={project.id} 
                  onClick={() => setSelectedProject(project)}
                  style={{
                    background: 'var(--color-bg-panel)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '200px',
                    cursor: 'pointer',
                    transition: 'transform 0.1s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                >
                  {/* Шапка карточки (цвет проекта) */}
                  <div style={{
                    background: project.color,
                    padding: '1rem 1.5rem',
                    borderBottom: '1px solid var(--color-border)',
                  }}>
                    <h3 style={{ margin: 0, color: '#fff', fontSize: '1.2rem' }}>
                      {project.name}
                    </h3>
                  </div>
                  
                  {/* Тело карточки (статистика) */}
                  <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.75rem' }}>
                    
                    <div style={{ color: 'var(--color-text-main)', fontSize: '0.95rem' }}>
                      Выполнено задач: <strong>{completedTasks}</strong> / {totalTasks}
                    </div>

                    {/* Шкала прогресса */}
                    <div style={{ 
                      width: '100%', 
                      height: '8px', 
                      background: 'var(--color-border)', 
                      borderRadius: '4px', 
                      overflow: 'hidden' 
                    }}>
                      <div style={{ 
                        width: `${progressPercent}%`, 
                        height: '100%', 
                        background: project.color, 
                        transition: 'width 0.3s' 
                      }} />
                    </div>

                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', textAlign: 'left' }}>
                      {progressPercent}%
                    </div>

                  </div>
                </div>
              );
            })}

          </div>
        </div>
      )}

      <CreateProjectModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />

      <ProjectDetailsModal 
        project={selectedProject} 
        onClose={() => setSelectedProject(null)} 
      />

    </Layout>
  );
}