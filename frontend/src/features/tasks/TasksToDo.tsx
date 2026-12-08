import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTasks, updateTask } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';
import type { Task } from '../../shared/types/api';
import { isPast, differenceInDays, isToday, isTomorrow, isThisWeek, isThisMonth } from 'date-fns';
import { CreateTaskModal } from './CreateTaskModal';
import { TaskDetailsModal } from './TaskDetailsModal';

export function TasksToDo() {
  const queryClient = useQueryClient();
  
  // Состояния для фильтров
  const [filterType, setFilterType] = useState<'none' | 'project' | 'time'>('time');
  const [timeRange, setTimeRange] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'month'>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<number | 'all'>('all');
  
  // Состояния для модалок
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Загрузка данных
  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  // Мутация для чекбокса
  const toggleMutation = useMutation({
    mutationFn: ({ id, is_completed }: { id: number; is_completed: boolean }) => 
      updateTask({ id, new_is_completed: is_completed }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  // Фильтрация и сортировка
  const filteredTasks = useMemo(() => {
    let result = tasks.filter(t => !t.is_completed); // Только незавершенные

    // Фильтр по времени
    if (filterType === 'time' && timeRange !== 'all') {
      result = result.filter(t => {
        if (!t.planned_until) return false;
        const date = new Date(t.planned_until);
        if (timeRange === 'today') return isToday(date);
        if (timeRange === 'tomorrow') return isTomorrow(date);
        if (timeRange === 'week') return isThisWeek(date);
        if (timeRange === 'month') return isThisMonth(date);
        return true;
      });
    }

    // Фильтр по проекту
    if (filterType === 'project' && selectedProjectId !== 'all') {
      result = result.filter(t => t.project_id === selectedProjectId);
    }

    // Сортировка по дедлайну (самые срочные сверху)
    return result.sort((a, b) => {
      const timeA = a.planned_until ? new Date(a.planned_until).getTime() : Infinity;
      const timeB = b.planned_until ? new Date(b.planned_until).getTime() : Infinity;
      return timeA - timeB;
    });
  }, [tasks, filterType, timeRange, selectedProjectId]);

  // Вспомогательная функция для дедлайна
  const getDeadlineText = (deadlineStr: string | null) => {
    if (!deadlineStr) return '';
    const deadline = new Date(deadlineStr);
    if (isPast(deadline)) return 'Просрочено';
    const days = differenceInDays(deadline, new Date());
    if (days > 0) return `${days} дн.`;
    return 'Сегодня';
  };

  return (
    <div style={{ 
      background: 'var(--color-bg-panel)', 
      border: '3px solid var(--color-accent-muted)', 
      borderRadius: '12px',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      height: '100%',      
      flex: 1, // <--- ДОБАВИТЬ ЭТО (чтобы карточка тянулась)
      minHeight: 0, // <--- ДОБАВИТЬ ЭТО (важно для работы скролла)
      width: '100%',
    }}>
      
      {/* ФИОЛЕТОВАЯ ШАПКА (как и была, с 3 кнопками) */}
      <div style={{ 
        background: 'var(--color-accent-muted)', 
        padding: '1rem 1.5rem', 
        borderBottom: '1px solid var(--color-accent)',
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        flexShrink: 0
      }}>
        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.2rem' }}>Задачи</h2>
        
        <div style={{ display: 'flex', gap: '0.5rem' }}>

          <select 
            value={filterType === 'time' ? timeRange : filterType === 'project' ? selectedProjectId : 'all'} 
            onChange={e => {
              if (filterType === 'time') setTimeRange(e.target.value as any);
              if (filterType === 'project') setSelectedProjectId(e.target.value === 'all' ? 'all' : Number(e.target.value));
            }} 
            style={selectStyle}
            disabled={filterType === 'none'}
          >
            {filterType === 'time' && (
              <>
                <option style={optionStyle} value="all">Время</option>
                <option style={optionStyle} value="today">Сегодня</option>
                <option style={optionStyle} value="tomorrow">Завтра</option>
                <option style={optionStyle} value="week">Неделя</option>
                <option style={optionStyle} value="month">Месяц</option>
              </>
            )}
            {filterType === 'project' && (
              <>
                <option style={optionStyle} value="all">Проекты</option>
                {projects.map(p => (
                  <option key={p.id} style={optionStyle} value={p.id}>{p.name}</option>
                ))}
              </>
            )}
            {filterType === 'none' && <option style={optionStyle} value="all">Фильтры</option>}
          </select>
          
          <button 
            onClick={() => {
              const types: ('none' | 'project' | 'time')[] = ['time', 'project', 'none'];
              setFilterType(types[(types.indexOf(filterType) + 1) % types.length]);
            }} 
            style={iconBtnStyle}
            title="Тип фильтра"
          >
            {'☰'}
          </button>

          <button 
            onClick={() => setIsCreateOpen(true)} style={iconBtnStyle} title="Новая задача">+
          </button>

        </div>
      </div>

      {/* СПИСОК ЗАДАЧ (В СТИЛЕ ЗАПИСЕЙ) */}
      <div style={{ 
        overflowY: 'auto', 
        flex: 1,
        minHeight: 0,
        scrollbarColor: 'var(--color-border) transparent',
        scrollbarWidth: 'thin'
      }}>
        {isLoadingTasks ? (
          <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>Загрузка...</p>
        ) : filteredTasks.length === 0 ? (
          <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>Нет активных задач</p>
        ) : (
          <div>
            {filteredTasks.map(task => {
              const project = projects.find(p => p.id === task.project_id);
              const projectColor = project?.color || 'var(--color-accent)';

              return (
                <div 
                  key={task.id} 
                  onClick={() => setSelectedTask(task)}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '40px 1fr auto', // Чекбокс, Название (с кружком), Дедлайн
                    alignItems: 'center',
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid var(--color-border)',
                    gap: '1rem',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  
                  {/* 1. Чекбокс (серый) */}
                  <div style={{ display: 'flex', justifyContent: 'center' }} onClick={e => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      checked={task.is_completed} 
                      onChange={(e) => toggleMutation.mutate({ id: task.id, is_completed: e.target.checked })}
                      style={{ 
                        cursor: 'pointer', 
                        accentColor: '#666666', // <--- Сделали чекбокс серым
                        transform: 'scale(1.1)' 
                      }}
                    />
                  </div>
                  
                  {/* 2. Название задачи (с цветным кружком) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ 
                      width: 10, 
                      height: 10, 
                      borderRadius: '50%', 
                      background: projectColor, 
                      flexShrink: 0 
                    }} />
                    <span style={{ color: 'var(--color-text-main)' }}>
                      {task.name}
                    </span>
                  </div>
                  
                  {/* 3. Дедлайн */}
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', paddingRight: '1rem' }}>
                    {getDeadlineText(task.planned_until)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* МОДАЛКИ */}
      <CreateTaskModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      {selectedTask && (
         <TaskDetailsModal 
           task={selectedTask} 
           project={projects.find(p => p.id === selectedTask.project_id)}
           onClose={() => setSelectedTask(null)} 
         />
      )}
    </div>
  );
}

// Стили
const iconBtnStyle = {
  background: 'rgba(0,0,0,0.2)',
  border: 'none', 
  color: '#fff',
  width: '32px', 
  height: '32px', 
  borderRadius: '6px', 
  display: 'flex', 
  alignItems: 'center', 
  justifyContent: 'center', 
  cursor: 'pointer', 
  fontSize: '1.2rem', 
  padding: 0
};

const selectStyle = {
  background: 'rgba(0,0,0,0.2)', 
  border: '1px solid var(--color-border)', 
  color: '#ffffff',
  height: '32px', 
  borderRadius: '6px', 
  padding: '0 0.5rem', 
  outline: 'none', 
  cursor: 'pointer',
  fontSize: '0.9rem',
  maxWidth: '120px'
};

const optionStyle = {
  background: '#2a2a2a',
  color: '#fff'
};