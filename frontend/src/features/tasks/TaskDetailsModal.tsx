import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Task, Project } from '../../shared/types/api';
import { deleteTask, getTasks } from '../../shared/api/tasks';
import { EditTaskModal } from './EditTaskModal';
import { getRecords } from '../../shared/api/records';

import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface TaskDetailsModalProps {
  task: Task | null;
  project?: Project;
  onClose: () => void;
}

export function TaskDetailsModal({ task: initialTask, project, onClose }: TaskDetailsModalProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  // Загрузка списка актуальных задач
  const { data: allTasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const { data: allRecords = [] } = useQuery({ queryKey: ['records'], queryFn: getRecords });

  // Поиск актуальной версии задачи по ID
  const task = allTasks.find(t => t.id === initialTask?.id) || initialTask;

  const taskRecords = allRecords.filter(r => r.task_id === task?.id);
  
  const totalSeconds = taskRecords.reduce((acc, record) => {
    const start = new Date(record.start_time).getTime();
    const end = record.end_time ? new Date(record.end_time).getTime() : new Date().getTime();
    const duration = Math.max(0, Math.floor((end - start) / 1000));
    return acc + duration;
  }, 0);

  // Форматирование в "Чч Мм" или "Мм Сс"
  const formatTotalTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}ч ${m}м`;
    return `${m}м ${s}с`;
  };

  const deleteMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
  });

  if (!task) return null;

  const handleDelete = () => {
    deleteMutation.mutate(task.id);
  };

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
          maxWidth: '500px', 
          border: '1px solid var(--color-border)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
        }}>
          
          {/* Шапка */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start', 
            marginBottom: '1.5rem' 
          }}>

            <div>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem' 
              }}>

                <h2 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-main)' }}>{task.name}</h2>

                {/* Кнопка-карандаш */}
                <button onClick={() => setIsEditing(true)} style={{ 
                  background: 'transparent', 
                  border: 'none', 
                  color: 'var(--color-text-muted)', 
                  cursor: 'pointer', fontSize: '1.2rem' 
                }} title="Редактировать">✎
                </button>

              </div>
              {project && (
                <div style={{ 
                  display: 'flex',
                   alignItems: 'center', 
                   gap: '0.5rem', 
                   color: 'var(--color-text-muted)', 
                   fontSize: '0.9rem' 
                  }}>
                  
                  <span style={{ 
                    width: 10, 
                    height: 10, 
                    borderRadius: '50%', 
                    background: project.color 
                  }} />
                  Проект: {project.name}
                </div>

              )}
            </div>

            <button onClick={onClose} 
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--color-text-muted)', 
              fontSize: '1.5rem', 
              cursor: 'pointer' }}>
                ×
              </button>
          </div>

          {/* Детали */}
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '1rem', 
            marginBottom: '2rem' 
          }}>

            {task.tags && task.tags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                {task.tags.map(tag => (
                  <span key={tag.id} style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    background: 'var(--color-bg-input)',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '12px',
                    fontSize: '0.8rem',
                    color: 'var(--color-text-main)',
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: tag.color }} />
                    {tag.name}
                  </span>
                ))}
              </div>
            )}

            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              borderBottom: '1px solid var(--color-border)', 
              paddingBottom: '0.5rem' 
            }}>
              
              <span style={{ color: 'var(--color-text-muted)' }}>Статус:</span>
              
              <span style={{ color: task.is_completed ? 'var(--color-accent)' : 'var(--color-text-main)' }}>
                {task.is_completed ? 'Выполнена' : 'В процессе'}
              </span>

            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              
              <span style={{ color: 'var(--color-text-muted)' }}>Дедлайн:</span>
              
              <span style={{ color: 'var(--color-text-main)' }}>
                {task.planned_until ? format(new Date(task.planned_until), 'dd MMMM yyyy, HH:mm', { locale: ru }) : 'Нет'}
              </span>

            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              
              <span style={{ color: 'var(--color-text-muted)' }}>
                Создана:
              </span>

              <span style={{ color: 'var(--color-text-main)' }}>
                {format(new Date(task.start), 'dd MMMM yyyy, HH:mm', { locale: ru })}
              </span>

            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Время выполнения:</span>
              <span style={{ color: 'var(--color-text-main)', fontWeight: 600 }}>
                {totalSeconds > 0 ? formatTotalTime(totalSeconds) : '0м'}
              </span>
            </div>

          </div>

          {/* Кнопки */}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            
            <button onClick={handleDelete} disabled={deleteMutation.isPending} 
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: 'transparent', 
              border: '1px solid var(--color-danger)', 
              color: 'var(--color-danger)', 
              borderRadius: '8px', 
              cursor: 'pointer' }}>
              {deleteMutation.isPending ? 'Удаление...' : 'Удалить задачу'}
            </button>

            <button onClick={() => setIsEditing(true)} 
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: 'var(--color-accent)', 
              border: 'none', color: '#fff', 
              borderRadius: '8px', 
              cursor: 'pointer' 
            }}>
              Редактировать
            </button>

          </div>

        </div>
      </div>

      {/* модальное окно редактирования */}
      {isEditing && (
        <EditTaskModal 
          task={task} 
          onClose={() => {
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
          }} 
        />
      )}
    </>
  );
}
