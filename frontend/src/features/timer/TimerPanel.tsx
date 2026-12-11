import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTimer } from './TimerContext';
import { getTasks } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';
import { hexToRgba } from '../../shared/utils/colors';
import type { Project } from '../../shared/types/api';

interface TimerPanelProps {
  projects: Project[];
}

export function TimerPanel({ projects }: TimerPanelProps) {
  const { isRunning, elapsedSeconds, activeTaskName, startTimer, stopTimer } = useTimer();
  
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTaskName, setSelectedTaskName] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [isNewTask, setIsNewTask] = useState(false);
  
  // Состояние для строки поиска
  const [searchQuery, setSearchQuery] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);

  // Синхронизация с глобальным таймером
  useEffect(() => {
    if (isRunning && activeTaskName) {
      setSelectedTaskName(activeTaskName);
      const task = tasks.find(t => t.name === activeTaskName);
      if (task) setSelectedProjectId(task.project_id);
    }
  }, [isRunning, activeTaskName, tasks]);

  // Закрытие выпадающего окна по клику вне
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Форматирование времени
  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const uniqueTasks = Array.from(new Set(tasks.map(t => t.name))).map(name => {
    const task = tasks.find(t => t.name === name)!;
    const project = projects.find(p => p.id === task.project_id);
    return { name, projectId: task.project_id, projectName: project?.name, color: project?.color };
  });

  
  const displayedTasks = searchQuery.trim() 
    ? uniqueTasks.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : uniqueTasks.slice(0, 5);

  
  const handleStart = () => {
    if (!selectedTaskName) return;
    startTimer(selectedTaskName, isNewTask);
  };

  const handleStop = () => stopTimer();

  const handleReset = () => {
    if (isRunning) return;
    setSelectedTaskName(null);
    setSelectedProjectId(null);
    setIsNewTask(false);
  };

  const handleSelectTask = (taskName: string, projectId: number | null) => {
    setSelectedTaskName(taskName);
    setSelectedProjectId(projectId);
    setIsNewTask(false);
    setIsDropdownOpen(false);
    setSearchQuery('');
  };

  const handleCreateNew = () => {
    if (!searchQuery.trim()) return;
    setSelectedTaskName(searchQuery.trim());
    setSelectedProjectId(null);
    setIsNewTask(true);
    setIsDropdownOpen(false);
    setSearchQuery('');
  };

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
    <div ref={containerRef} style={{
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
      
      {/* шапка карточки */}
      <div 
        onClick={() => {
          if (isRunning) return;
          if (selectedTaskName) {
            handleReset();
          } else {
            setIsDropdownOpen(true);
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

      {/* выпадающее окно */}
      {isDropdownOpen && !isRunning && !selectedTaskName && (
        <div style={{
          position: 'absolute',
          top: '1.5rem',
          left: '1.5rem',
          right: '1.5rem',
          background: 'var(--color-bg-input)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          zIndex: 20,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Поле поиска */}
          <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--color-border)' }}>
            <input
              type="text"
              autoFocus
              placeholder="Поиск задачи..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text-main)',
                outline: 'none',
                fontSize: '0.95rem'
              }}
            />
          </div>

          {/* Список задач */}
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {displayedTasks.length === 0 ? (
              <div style={{ padding: '1rem', color: 'var(--color-text-muted)', textAlign: 'center', fontSize: '0.9rem' }}>
                Ничего не найдено
              </div>
            ) : (
              displayedTasks.map(task => (
                <div 
                  key={task.name}
                  onClick={() => handleSelectTask(task.name, task.projectId)}
                  style={{ 
                    padding: '0.75rem 1rem', 
                    cursor: 'pointer', 
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: task.color || 'var(--color-accent)', flexShrink: 0 }} />
                  <span style={{ color: 'var(--color-text-main)', flex: 1 }}>{task.name}</span>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', opacity: 0.7 }}>
                    {task.projectName || 'Без проекта'}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Кнопка создания новой задачи*/}
          {searchQuery.trim() && (
            <div 
              onClick={handleCreateNew}
              style={{ 
                padding: '0.75rem 1rem', 
                cursor: 'pointer', 
                color: 'var(--color-accent)',
                borderTop: '1px solid var(--color-border)',
                fontSize: '0.9rem',
                fontWeight: 600
              }}
            >
              + Создать "{searchQuery.trim()}"
            </div>
          )}
        </div>
      )}

      {/* таймер */}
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

      {/* кнопки */}
      <div style={{ 
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: '0.5rem' 
      }}>
        {state === 1 && <div />}

        {state === 2 && (
          <button onClick={handleStart} style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--color-accent)', border: 'none', cursor: 'pointer', color: '#fff', fontSize: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            ▶
          </button>
        )}

        {state === 3 && (
          <button onClick={handleStop} style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--color-accent-blue)', border: 'none', cursor: 'pointer', color: '#fff', fontSize: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            ⏹
          </button>
        )}
      </div>
    </div>
  );
}
