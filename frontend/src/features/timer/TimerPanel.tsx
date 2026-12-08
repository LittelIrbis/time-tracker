import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTasks, createTask } from '../../shared/api/tasks';
import { startRecord, stopRecord } from '../../shared/api/records';
import type { Project } from '../../shared/types/api';
import { hexToRgba } from '../../shared/utils/colors'; // Убедись, что утилита создана

interface TimerPanelProps {
  projects: Project[];
}

export function TimerPanel({ projects }: TimerPanelProps) {
  const queryClient = useQueryClient();
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTaskName, setSelectedTaskName] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [activeRecordId, setActiveRecordId] = useState<number | null>(null);

  // Загружаем задачи
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  
  // Берем последние 5 уникальных задач
  const recentTasks = Array.from(new Set(tasks.map(t => t.name))).slice(0, 5);

  // Тиканье таймера
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // --- МУТАЦИИ ---
  const startMutation = useMutation({
    mutationFn: async (name: string) => {
      // 1. Создаем задачу (пока без привязки к проекту, так как в модалке создания задачи проекта нет)
      const task = await createTask({ name, start: new Date().toISOString(), end: null });
      // 2. Создаем запись времени
      const record = await startRecord(task.id);
      return { task, record };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setIsRunning(true);
      setElapsedSeconds(0);
      setActiveRecordId(data.record.id); 
      setActiveTaskId(data.task.id);
    }
  });

  const stopMutation = useMutation({
    mutationFn: (recordId: number) => stopRecord(recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setIsRunning(false);
      setActiveRecordId(null);
      setActiveTaskId(null);
      handleReset(); // Сбрасываем выбранную задачу и цвет
    }
  });

  // --- ОБРАБОТЧИКИ ---
  const handleStart = () => {
    if (!selectedTaskName) return;
    startMutation.mutate(selectedTaskName);
  };

  const handleStop = () => {
    if (activeRecordId) stopMutation.mutate(activeRecordId);
  };

  const handleReset = () => {
    if (isRunning) return;
    setSelectedTaskName(null);
    setSelectedProjectId(null);
    setElapsedSeconds(0);
  };

  const handleSelectTask = (taskName: string) => {
    setSelectedTaskName(taskName);
    // Находим задачу по имени, чтобы взять её project_id
    const task = tasks.find(t => t.name === taskName);
    setSelectedProjectId(task?.project_id || null);
    setIsDropdownOpen(false);
  };

  // --- ЛОГИКА ЦВЕТОВ ---
  const state = isRunning ? 3 : (selectedTaskName ? 2 : 1);

  // Определяем базовый цвет проекта (или фиолетовый, если проекта нет)
  const projectColor = selectedProjectId 
    ? projects.find(p => p.id === selectedProjectId)?.color || 'var(--color-accent)'
    : 'var(--color-accent)';

  // Вычисляем цвет фона карточки
  let cardBgColor = 'var(--color-bg-panel)'; 
  if (state === 3) {
    cardBgColor = hexToRgba(projectColor, 0.8); // Яркий
  } else if (state === 2) {
    cardBgColor = hexToRgba(projectColor, 0.3); // Бледный
  }

  // Цвет поля ввода (должен быть чуть светлее/темнее фона)
  let inputBgColor = 'var(--color-bg-input)';
  if (state === 3) inputBgColor = hexToRgba(projectColor, 0.9);
  if (state === 2) inputBgColor = hexToRgba(projectColor, 0.4);

  return (
    <div style={{
      background: cardBgColor,
      border: '3px solid var(--color-accent-muted)',
      borderRadius: '12px',
      padding: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      position: 'relative',
      transition: 'background 0.3s ease',
      width: '100%',
      aspectRatio: '1 / 1',
      boxSizing: 'border-box',
    }}>
      
      {/* ШАПКА КАРТОЧКИ */}
      <div 
        onClick={() => {
          if (isRunning) return;
          if (selectedTaskName) {
            handleReset();
          } else {
            setIsDropdownOpen(!isDropdownOpen);
          }
        }}
        style={{
          background: inputBgColor,
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          padding: '0.75rem',
          cursor: isRunning ? 'default' : 'pointer',
          color: selectedTaskName ? 'var(--color-text-main)' : 'var(--color-text-muted)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'background 0.3s ease'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {selectedTaskName && (
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: projectColor }} />
          )}
          <span>{selectedTaskName || 'Новая задача'}</span>
        </div>
        
        {!isRunning && (
          <span>{selectedTaskName ? '✕' : '▼'}</span>
        )}
      </div>

      {/* ВЫПАДАЮЩИЙ СПИСОК */}
      {isDropdownOpen && !isRunning && !selectedTaskName && (
        <div style={{
          position: 'absolute',
          top: '4.2rem', left: '1.5rem', right: '1.5rem',
          background: 'var(--color-bg-input)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          zIndex: 10,
          overflow: 'hidden'
        }}>
          {recentTasks.length === 0 && (
            <div style={{ padding: '0.5rem 1rem', color: 'var(--color-text-muted)' }}>
              Нет недавних задач
            </div>
          )}
          {recentTasks.map(taskName => (
            <div 
              key={taskName}
              onClick={() => handleSelectTask(taskName)}
              style={{ padding: '0.5rem 1rem', cursor: 'pointer', borderBottom: '1px solid var(--color-border)' }}
            >
              {taskName}
            </div>
          ))}
          <div 
            onClick={() => {
              const newName = prompt('Введите название новой задачи:');
              if (newName) {
                handleSelectTask(newName);
              }
            }}
            style={{ padding: '0.5rem 1rem', cursor: 'pointer', color: 'var(--color-accent)' }}
          >
            + Новая задача
          </div>
        </div>
      )}

      {/* ТАЙМЕР */}
      {(state === 2 || state === 3) && (
        <div style={{
          fontSize: '3.5rem',
          fontWeight: 'bold',
          textAlign: 'center',
          color: 'var(--color-text-main)',
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '2px',
          margin: '1rem 0'
        }}>
          {formatTime(elapsedSeconds)}
        </div>
      )}

      {/* КНОПКИ УПРАВЛЕНИЯ */}
      <div style={{ 
        flex: 1,
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'center', 
        paddingBottom: '0.5rem' 
      }}>
        {state === 1 && <div />}

        {state === 2 && (
          <button
            onClick={handleStart}
            disabled={startMutation.isPending}
            style={{
              width: '80px', height: '80px', borderRadius: '50%',
              background: 'var(--color-accent)', border: 'none',
              cursor: 'pointer', color: '#fff', fontSize: '2rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
          >
            {startMutation.isPending ? '⏳' : '▶'}
          </button>
        )}

        {state === 3 && (
          <button
            onClick={handleStop}
            style={{
              width: '80px', height: '80px', borderRadius: '50%',
              background: 'var(--color-accent-blue)',
              border: 'none',
              cursor: 'pointer', color: '#fff', fontSize: '2rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
          >
            ⏹
          </button>
        )}
      </div>
    </div>
  );
}