import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import type { Task } from '../shared/types/api';
import { getTasks } from '../shared/api/tasks';
import { CreateTaskModal } from '../features/tasks/CreateTaskModal';
import { TaskDetailsModal } from '../features/tasks/TaskDetailsModal';
import { updateTask } from '../shared/api/tasks';
import { getProjects } from '../shared/api/projects';

import { Layout } from '../app/Layout';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format, differenceInDays, differenceInHours, isPast } from 'date-fns';
import { ru } from 'date-fns/locale';


export function TasksPage() {

  const [sortAsc, setSortAsc] = useState(true);
  const [sortType, setSortType] = useState<'time' | 'name'>('time');
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'tomorrow' | 'overdue'>('all');
  const [projectFilter, setProjectFilter] = useState<number | 'all'>('all');

  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({ queryKey: ['projects'], queryFn: getProjects });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'planned' | 'completed'>('planned');

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const filteredAndSortedTasks = useMemo(() => {
    let result = [...tasks];

    // Фильтр по статусу
     if (statusFilter === 'planned') {
      result = result.filter(t => !t.is_completed);
    } else if (statusFilter === 'completed') {
      result = result.filter(t => t.is_completed);
    }

    // Фильтр по проекту
    if (projectFilter !== 'all') {
      result = result.filter(t => t.project_id === projectFilter);
    }

    // Фильтр по дедлайну
    if (dateRange !== 'all') {
      const today = new Date(); today.setHours(0,0,0,0);
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

      result = result.filter(t => {
        if (!t.planned_until) return false;
        const taskDate = new Date(t.planned_until); taskDate.setHours(0,0,0,0);
        
        switch (dateRange) {
          case 'today': return taskDate.getTime() === today.getTime();
          case 'tomorrow': return taskDate.getTime() === tomorrow.getTime();
          case 'overdue': return taskDate < today && !t.is_completed;
          default: return true;
        }
      });
    }

    // Сортировка
    result.sort((a, b) => {
      let valA, valB;
      if (sortType === 'name') {
        valA = a.name.toLowerCase(); valB = b.name.toLowerCase();
      } else {
      
        valA = a.planned_until ? new Date(a.planned_until).getTime() : Infinity;
        valB = b.planned_until ? new Date(b.planned_until).getTime() : Infinity;
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [tasks, projectFilter, dateRange, sortType, sortAsc, statusFilter]);

  const getDeadlineInfo = (deadlineStr: string | null, isCompleted: boolean) => {
    if (!deadlineStr) return <span style={{ color: 'var(--color-text-muted)' }}>
      Без дедлайна
    </span>;
    
    const deadline = new Date(deadlineStr);

    if (isCompleted) {
      return <span style={{ color: 'var(--color-text-muted)' }}>{format(deadline, 'dd MMM', { locale: ru })}</span>;
    }
    if (isPast(deadline)) {
      return <span style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
        Просрочено
      </span>;
    }

    const days = differenceInDays(deadline, new Date());
    const hours = differenceInHours(deadline, new Date());
    if (days > 0) return <span>{days} дн.</span>;
    return <span>{hours} ч.</span>;
  };

  const queryClient = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_completed }: { id: number; is_completed: boolean }) => 
      updateTask({ id, new_is_completed: is_completed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

    if (isLoadingTasks || isLoadingProjects) {
    return <Layout title="Задачи"><p style={{ color: 'var(--color-text-main)' }}>Загрузка...</p></Layout>;
  }

  return (
    <Layout title="Задачи">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        
        {/* Панель фильтров */}
        <div style={{ 
          display: 'flex', 
          gap: '1rem',
          flexWrap: 'wrap', 
          alignItems: 'center', 
          background: 'var(--color-bg-panel)', 
          padding: '1rem 1.5rem',
          borderRadius: '12px',
          border: '1px solid var(--color-border)'
        }}>
          {/* Кнопка направления сортировки */}
          <button onClick={() => setSortAsc(!sortAsc)} style={btnStyle}>
            {sortAsc ? '↑' : '↓'}
          </button>
          
          {/* Тип сортировки */}
          <select value={sortType} onChange={e => setSortType(e.target.value as any)} style={selectStyle}>
            <option value="time">По времени</option>
            <option value="name">По имени</option>
          </select>

          {/* Статус */}
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} style={selectStyle}>
            <option value="all">Все задачи</option>
            <option value="planned">В планах</option>
            <option value="completed">Завершено</option>
          </select>

          {/* Фильтр по дате */}
          <select value={dateRange} onChange={e => setDateRange(e.target.value as any)} style={selectStyle}>
            <option value="all">Все время</option>
            <option value="today">Сегодня</option>
            <option value="tomorrow">Завтра</option>
            <option value="overdue">Просрочено</option>
          </select>

          {/* Фильтр по проекту */}
          <select value={projectFilter} onChange={e => setProjectFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))} 
            style={selectStyle}
          >
            <option value="all">Все проекты</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        {/* список задач */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          
          {/* Кнопка создания задачи*/}
          <div 
            onClick={() => setIsModalOpen(true)}
            style={{
              background: 'transparent',
              border: '2px dashed var(--color-accent-muted)',
              borderRadius: '8px',
              padding: '2rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(124, 77, 255, 0.05)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <div style={{
              width: '32px', 
              height: '32px',
              borderRadius: '6px',
              border: '2px solid var(--color-accent)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--color-accent)', 
              fontSize: '1.2rem'
            }}>
              +
            </div>
            <span style={{ color: 'var(--color-text-main)', fontSize: '1.1rem' }}>
              Новая задача</span>
          </div>

          {/* Отображение задач */}
          {filteredAndSortedTasks.length === 0 && (
            <p style={{ 
              color: 'var(--color-text-muted)', 
              textAlign: 'center', 
              marginTop: '1rem' }}>Задач не найдено</p>
            )
          }

          {filteredAndSortedTasks.map(task => {
            const project = projects.find(p => p.id === task.project_id);
            const projectColor = project?.color || '#888'; // Если проекта нет — серый

            return (
              <div key={task.id}
                onClick={() => setSelectedTask(task)}
                style={{
                  background: 'var(--color-bg-panel)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  padding: '0', 
                  display: 'flex',
                  alignItems: 'stretch',
                  opacity: task.is_completed ? 0.6 : 1,
                  overflow: 'hidden',
                  minHeight: '80px',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-bg-panel)'}
              >
                
                {/* цвет проекта*/}
                <div style={{ 
                  width: '10px', 
                  background: projectColor, 
                  flexShrink: 0
                }} />

                {/* остальное содержание карточки */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '1rem', 
                  padding: '1rem',
                  flex: 1,
                  boxSizing: 'border-box'
                }}>
                  
                  {/* Чекбокс */}
                  <input 
                    type="checkbox" 
                    checked={task.is_completed} 
                    readOnly 
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      toggleMutation.mutate({ 
                        id: task.id, 
                        is_completed: e.target.checked 
                      });
                    }}
                    style={{ 
                      cursor: 'pointer', 
                      accentColor: 'var(--color-accent)', 
                      transform: 'scale(1.8)' 
                    }}
                  />
                  
                  {/* Название задачи */}
                  <div style={{ 
                    flex: 1, 
                    color: 'var(--color-text-main)', 
                    textDecoration: task.is_completed ? 'line-through' : 'none' 
                  }}>
                    {task.name}
                  </div>
                  
                  {/* Дедлайн */}
                  {task.planned_until && (
                    <div style={{ 
                      color: 'var(--color-text-muted)', 
                      fontSize: '0.9rem', 
                      marginRight: '1rem' 
                    }}>
                      {format(new Date(task.planned_until), 'dd MMM', { locale: ru })}
                    </div>
                  )}

                  {/* Оставшееся время */}
                  <div style={{ 
                    fontWeight: 600, 
                    fontSize: '0.9rem', 
                    color: 'var(--color-text-main)', 
                    minWidth: '80px', 
                    textAlign: 'right' 
                  }}>
                    {getDeadlineInfo(task.planned_until, task.is_completed)}
                  </div>
                </div>
              </div>
            );
          })}

        </div>

      </div>


    <CreateTaskModal 
      isOpen={isModalOpen} 
      onClose={() => setIsModalOpen(false)} 
    />

    <TaskDetailsModal
      task={selectedTask}
      project={selectedTask ? projects.find(p => p.id === selectedTask.project_id) : undefined}
      onClose={() => setSelectedTask(null)}
    />

    </Layout>
  );
}

const btnStyle = {
  background: 'var(--color-bg-input)', 
  border: '1px solid var(--color-border)', 
  color: 'var(--color-text-main)', 
  padding: '0.6rem 1.2rem',
  borderRadius: '8px', 
  cursor: 'pointer', 
  fontSize: '0.95rem'
};

const selectStyle = {
  background: 'var(--color-bg-input)',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text-main)',
  padding: '0.6rem 1.2rem',
  borderRadius: '8px',
  outline: 'none',
  cursor: 'pointer',
  fontSize: '0.95rem'
};
