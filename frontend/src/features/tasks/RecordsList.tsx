import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import type { Record as RecordItem } from '../../shared/types/api';
import { getRecords } from '../../shared/api/records';
import { getTasks } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';
import { getDayLabel } from '../../shared/utils/time';
import { RecordDetailsModal } from '../records/RecordDetailsModal';

import { format } from 'date-fns';
import { ru } from 'date-fns/locale';


export function RecordsList() {
  // Состояние выбранной записи
  const [selectedRecord, setSelectedRecord] = useState<RecordItem | null>(null);

  const { data: records = [], isLoading: isLoadingRecords } = useQuery({ 
    queryKey: ['records'], 
    queryFn: getRecords 
  });
  
  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery({ 
    queryKey: ['tasks'], 
    queryFn: getTasks 
  });

  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects
  });

  if (isLoadingRecords || isLoadingTasks || isLoadingProjects) return <p style={{ padding: '1rem' }}>
    Загрузка...
  </p>;

  const sortedRecords = [...records].sort(
    (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
  );

  const grouped: Record<string, typeof sortedRecords> = {};
  for (const record of sortedRecords) {
    const label = getDayLabel(record.start_time);
    if (!grouped[label]) grouped[label] = [];
    grouped[label].push(record);
  }

  const getTaskInfo = (taskId: number) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return { name: 'Неизвестная задача', color: 'var(--color-accent)' };
    
    const project = projects.find(p => p.id === task.project_id);
    return {
      name: task.name,
      color: project?.color || 'var(--color-accent)'
    };
  };

  const formatDuration = (start: string, end: string | null) => {
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date();
    const diff = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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
      minHeight: '200px',
      width: '100%',
    }}>
      {/* Шапка */}
      <div style={{ 
        background: 'var(--color-accent-muted)', 
        padding: '1rem 1.5rem', 
        borderBottom: '1px solid var(--color-accent)',
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        flexShrink: 0
      }}>
        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.2rem' }}>
          Записи
        </h2>
      </div>

      {/* список */}
      <div style={{ 
        overflowY: 'auto', 
        flex: 1,        
        minHeight: 0,   
        scrollbarColor: 'var(--color-border) transparent',
        scrollbarWidth: 'thin'
      }}>
        {sortedRecords.length === 0 ? (
          <p style={{ 
            padding: '1.5rem', 
            color: 'var(--color-text-muted)' 
          }}>
            Пока нет записей
          </p>

        ) : (
          <div>
            {Object.entries(grouped).map(([dayLabel, dayRecords]) => (
              <div key={dayLabel}>

                {/* Заголовок дня */}
                <div style={{ 
                  padding: '0.5rem 1rem', 
                  background: 'var(--color-bg-input)', 
                  color: 'var(--color-text-muted)', 
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderBottom: '1px solid var(--color-border)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 1
                }}>
                  {dayLabel}
                </div>
                
                {/* Строки записей */}
                {dayRecords.map(record => {
                  const taskInfo = getTaskInfo(record.task_id);

                  return (
                    <div 
                      key={record.id} 
                      onClick={() => setSelectedRecord(record)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '80px 1fr auto',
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
                      <span style={{ color: 'var(--color-text-muted)' }}>
                        {format(new Date(record.start_time), 'HH:mm', { locale: ru })}
                      </span>

                      <span style={{ 
                        fontWeight: record.end_time ? 400 : 600, 
                        color: 'var(--color-text-main)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '0.75rem' 
                        }}>

                        <span style={{ 
                          width: 10, 
                          height: 10, 
                          borderRadius: '50%', 
                          background: taskInfo.color, 
                          flexShrink: 0 
                        }} />
                        {taskInfo.name}
                        
                        {!record.end_time && (
                          <span style={{
                            display: 'inline-block', 
                            width: 8, 
                            height: 8, 
                            borderRadius: '50%',
                            background: 'var(--color-danger)', 
                            marginLeft: '0.5rem', 
                            animation: 'pulse 1.5s infinite'
                          }} title="Идёт сейчас" />
                        )}
                      </span>

                      <span style={{ 
                        fontVariantNumeric: 'tabular-nums', 
                        color: 'var(--color-text-main)', 
                        fontWeight: record.end_time ? 400 : 600 
                      }}>
                        {formatDuration(record.start_time, record.end_time)}
                      </span>

                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* модальное окно */}
      <RecordDetailsModal
        record={selectedRecord}
        task={selectedRecord ? tasks.find(t => t.id === selectedRecord.task_id) : undefined}
        project={
          selectedRecord 
            ? projects.find(p => p.id === tasks.find(t => t.id === selectedRecord.task_id)?.project_id) 
            : undefined
        }
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  );
}
