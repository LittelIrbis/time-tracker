import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useTimer } from './TimerContext'; // <--- Импортируем контекст
import { getTasks } from '../../shared/api/tasks';
import { hexToRgba } from '../../shared/utils/colors';
import type { Project } from '../../shared/types/api';

interface TimerPanelProps {
  projects: Project[];
}

export function TimerPanel({ projects }: TimerPanelProps) {
  // 1. Берем состояние и экшены из глобального контекста
  const { isRunning, elapsedSeconds, activeTaskName, startTimer, stopTimer } = useTimer();
  
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  
  // 2. Локальное состояние для UI (выбор задачи, открыт ли список)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTaskName, setSelectedTaskName] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isNewTask, setIsNewTask] = useState(false);

  // 3. Синхронизация: если таймер запущен глобально, показываем его задачу
    useEffect(() => {
    if (isRunning && activeTaskName) {
      setSelectedTaskName(activeTaskName);
      
      // Находим задачу по имени, чтобы восстановить её project_id
      const task = tasks.find(t => t.name === activeTaskName);
      if (task) {
        setSelectedProjectId(task.project_id);
      }
    }
  }, [isRunning, activeTaskName, tasks]); // <--- Добавили tasks в зависимости

  const recentTasks = Array.from(new Set(tasks.map(t => t.name))).slice(0, 5);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // --- ОБРАБОТЧИКИ ---
  const handleStart = () => {
    if (!selectedTaskName) return;
    startTimer(selectedTaskName, isNewTask);
  };

  const handleStop = () => {
    stopTimer();
  };

  const handleReset = () => {
    if (isRunning) return;
    setSelectedTaskName(null);
    setSelectedProjectId(null);
    setIsNewTask(false);
  };

  const handleSelectTask = (taskName: string) => {
    setSelectedTaskName(taskName);
    const task = tasks.find(t => t.name === taskName);
    setSelectedProjectId(task?.project_id || null);
    setIsNewTask(false);
    setIsDropdownOpen(false);
  };

  // --- ЛОГИКА ЦВЕТОВ ---
  const state = isRunning ? 3 : (selectedTaskName ? 2 : 1);

  const projectColor = selectedProjectId 
    ? projects.find(p => p.id === selectedProjectId)?.color || 'var(--color-accent)'
    : 'var(--color-accent)';

  let cardBgColor = 'var(--color-bg-panel)'; 
  if (state === 3) cardBgColor = hexToRgba(projectColor, 0.8);
  else if (state === 2) cardBgColor = hexToRgba(projectColor, 0.3);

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
                setSelectedTaskName(newName);
                setIsNewTask(true);
              }
              setIsDropdownOpen(false);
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
            style={{
              width: '80px', height: '80px', borderRadius: '50%',
              background: 'var(--color-accent)', border: 'none',
              cursor: 'pointer', color: '#fff', fontSize: '2rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
          >
            ▶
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