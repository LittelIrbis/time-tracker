import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProjects } from '../shared/api/projects';
import { CreateProjectModal } from '../features/projects/CreateProjectModal';
import type { Project } from '../shared/types/api';
import { Layout } from '../app/Layout';
import { ProjectDetailsModal } from '../features/projects/ProjectDetailsModal';

export function ProjectsPage() {
  // Состояния для сортировки
  const [sortBy, setSortBy] = useState<'name' | 'created_at' | 'default_deadline'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null); // Просмотр

  // Загружаем проекты
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  });

  // Логика сортировки
  const sortedProjects = useMemo(() => {
    const sorted = [...projects].sort((a, b) => {
      let valA, valB;
      if (sortBy === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else {
        // Для дат: если null, считаем как 0 (самые старые)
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
            {/* Кнопка направления сортировки */}
            <button
              onClick={() => setSortAsc(!sortAsc)}
              style={{
                background: 'var(--color-bg-panel)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-main)',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
              title="Изменить направление сортировки"
            >
              {sortAsc ? '↑' : '↓'}
            </button>

            {/* Выпадающий список*/}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              style={{
                background: 'var(--color-bg-panel)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-main)',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem',
                outline: 'none'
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
            {sortedProjects.map(project => (
              <div 
                key={project.id} 
                onClick={() => setSelectedProject(project)} // <--- Открываем детали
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
                {/* Шапка карточки*/}
                <div style={{
                  background: project.color, // <--- Используем цвет проекта
                  padding: '1rem 1.5rem',
                  borderBottom: '1px solid var(--color-border)',
                }}>
                  <h3 style={{ margin: 0, color: '#fff', fontSize: '1.2rem' }}>
                    {project.name}
                  </h3>
                </div>
                
                {/* Тело карточки */}
                <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--color-text-main)', fontSize: '1.3rem' }}>
                    Выполнено задач: 0/0
                    Прогресс: 0%
                  </ul>
                </div>
              </div>
            ))}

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