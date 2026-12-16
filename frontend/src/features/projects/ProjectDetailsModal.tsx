import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteProject, getProjectStats, getProjects } from '../../shared/api/projects';
import { getTasks, updateTask } from '../../shared/api/tasks';
import { EditProjectModal } from './EditProjectModal';
import { CreateTaskModal } from '../tasks/CreateTaskModal';
import type { Project } from '../../shared/types/api';

import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface ProjectDetailsModalProps {
  project: Project | null;
  onClose: () => void;
}

export function ProjectDetailsModal({ project: initialProject, onClose }: ProjectDetailsModalProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });
  const project = projects.find(p => p.id === initialProject?.id) || initialProject;

  const { data: stats } = useQuery({
    queryKey: ['project-stats', project?.id],
    queryFn: () => project ? getProjectStats(project.id) : null,
    enabled: !!project, // Запрос выполняется только если проект существует
  });

  const { data: allTasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const projectTasks = allTasks.filter(t => t.project_id === project?.id);
  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      onClose();
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_completed }: { id: number; is_completed: boolean }) => 
      updateTask({ id, new_is_completed: is_completed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats', project?.id] });
    },
  });

  if (!project) return null;

  const totalTasks = stats?.total_tasks || 0;
  const completedTasks = stats?.completed_tasks || 0;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <>
      <div style={{
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.7)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        zIndex: 1000
      }}>
        <div style={{
          background: 'var(--color-bg-panel)', 
          padding: '2rem', 
          borderRadius: '12px',
          width: '100%', 
          maxWidth: '600px', 
          maxHeight: '90vh', 
          overflowY: 'auto',
          border: '1px solid var(--color-border)', 
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
        }}>
          
          {/* Шапка окна */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              
              <span style={{ width: 16, height: 16, borderRadius: '50%', background: project.color }} />
              
              <h2 style={{ margin: 0, color: 'var(--color-text-main)' }}>{project.name}</h2>
              
              <button onClick={() => setIsEditing(true)} 
              style={{ 
                background: 'transparent', 
                border: 'none', 
                color: 'var(--color-text-muted)', 
                cursor: 'pointer', fontSize: '1.2rem' 
              }}
                 title="Редактировать">✎</button>
            </div>

            <button onClick={onClose} style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--color-text-muted)', 
              fontSize: '1.5rem', 
              cursor: 'pointer' 
            }}>×</button>
          </div>

          {/* Описание */}
          <p style={{ color: 'var(--color-text-main)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
            {project.description || 'Описание отсутствует'}
          </p>

          {/* Статистика задач */}
          <div style={{ background: 'var(--color-bg-input)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
            
            <h3 style={{ margin: '0 0 1rem 0', color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Статистика задач</h3>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>
              <span>Выполнено: {completedTasks} / {totalTasks}</span>
              <span>{progressPercent}%</span>
            </div>

            <div style={{ width: '100%', height: '8px', background: 'var(--color-border)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${progressPercent}%`, height: '100%', background: project.color, transition: 'width 0.3s' }} />
            </div>
            
          </div>

          {/* Дедлайн */}
          <div style={{ background: 'var(--color-bg-input)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-main)', fontSize: '1.1rem' }}>
              Дедлайн
            2</h3>
            
            <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
              {project.default_deadline 
                ? `До ${format(new Date(project.default_deadline), 'dd MMMM yyyy, HH:mm', { locale: ru })}`
                : 'Не установлен'}
            </p>
          </div>

          {/* Список задач */}
          <div style={{ background: 'var(--color-bg-input)', padding: '1rem', borderRadius: '8px', marginBottom: '2rem' }}>
            
            {/* Заголовок блока задач и кнопка + */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Задачи</h3>
              <button 
                onClick={() => setIsCreateTaskOpen(true)}
                style={{ 
                  background: 'transparent', 
                  border: '0px', 
                  color: 'var(--color-text-main)', 
                  borderRadius: '6px', 
                  cursor: 'pointer', 
                  width: '28px', 
                  height: '28px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: '1.2rem', 
                  fontWeight: 'bold'
                }}
                title="Добавить задачу"
              >
                +
              </button>
            </div>
            
            {projectTasks.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>В этом проекте пока нет задач.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {projectTasks.map(task => (
                  <div 
                    key={task.id} 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.75rem', 
                      color: task.is_completed ? 'var(--color-text-muted)' : 'var(--color-text-main)', 
                      textDecoration: task.is_completed ? 'line-through' : 'none' 
                    }}
                  >
                    <input 
                      type="checkbox" 
                      checked={task.is_completed} 
                      onChange={(e) => toggleMutation.mutate({ id: task.id, is_completed: e.target.checked })}
                      style={{ cursor: 'pointer', accentColor: 'var(--color-accent)' }}
                    /> 
                    {task.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Кнопки */}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={() => deleteMutation.mutate(project.id)} disabled={deleteMutation.isPending} 
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: 'transparent', 
              border: '1px solid var(--color-danger)', 
              color: 'var(--color-danger)', 
              borderRadius: '8px', 
              cursor: 'pointer' 
            }}>
              {deleteMutation.isPending ? 'Удаление...' : 'Удалить проект'}
            </button>
            
            <button onClick={() => setIsEditing(true)} 
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: 'var(--color-accent)', 
              border: 'none', 
              color: '#fff', 
              borderRadius: '8px', 
              cursor: 'pointer' 
            }}>
              Редактировать
            </button>
          </div>

        </div>
      </div>

      {/* модалка редактирования проекта */}
      {isEditing && (
        <EditProjectModal 
          project={project} 
          onClose={() => {
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ['projects'] });
          }} 
        />
      )}

      {/* модалка создания задачи */}
      <CreateTaskModal 
        isOpen={isCreateTaskOpen} 
        onClose={() => setIsCreateTaskOpen(false)} 
        initialProjectId={project.id} 
      />
    </>
  );
}
