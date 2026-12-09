import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateRecord, deleteRecord } from '../../shared/api/records';
import type { Record, Task, Project } from '../../shared/types/api';
import { EditRecordModal } from './EditRecordModal';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface RecordDetailsModalProps {
  record: Record | null;
  task?: Task;
  project?: Project;
  onClose: () => void;
}

export function RecordDetailsModal({ record, task, project, onClose }: RecordDetailsModalProps) {
  const queryClient = useQueryClient();
  
  // Состояния для режима редактирования конкретных полей
  const [isEditingStart, setIsEditingStart] = useState(false);
  const [isEditingEnd, setIsEditingEnd] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  
  // Локальные состояния для значений полей
  const [startValue, setStartValue] = useState('');
  const [endValue, setEndValue] = useState('');

  const updateMutation = useMutation({
    mutationFn: updateRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setIsEditingStart(false);
      setIsEditingEnd(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      onClose();
    },
  });

  if (!record) return null;

  // Привязка к локальному времени для input type="datetime-local"
  const toLocalISO = (isoString: string | null) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  };

  const handleSave = (field: 'start' | 'end') => {
    const payload: any = { id: record.id };
    
    if (field === 'start') {
      payload.start_time = new Date(startValue).toISOString();
    } else {
      payload.end_time = endValue ? new Date(endValue).toISOString() : null;
    }
    
    updateMutation.mutate(payload);
  };

  const handleDelete = () => {
      deleteMutation.mutate(record.id);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: 'var(--color-bg-panel)', padding: '2rem', borderRadius: '12px',
        width: '100%', maxWidth: '500px', border: '1px solid var(--color-border)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        
        {/* Шапка */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-main)' }}>
              {task?.name || 'Неизвестная задача'}
            </h2>

            {project && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: project.color }} />
                Проект: {project.name}
              </div>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
        </div>

        {/* Строки с информацией */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
          
          {/* Строка: Время начала */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
            <span style={{ color: 'var(--color-text-muted)', minWidth: '120px' }}>Начало:</span>
            
            {isEditingStart ? (
              <div style={{ display: 'flex', gap: '0.5rem', flex: 1, justifyContent: 'flex-end' }}>
                <input 
                  type="datetime-local" 
                  value={startValue} 
                  onChange={e => setStartValue(e.target.value)}
                  style={inputStyle}
                />
                <button onClick={() => handleSave('start')} style={smallBtnStyle}>✓</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: 1, justifyContent: 'flex-end' }}>
                <span style={{ color: 'var(--color-text-main)' }}>
                  {format(new Date(record.start_time), 'dd MMM yyyy, HH:mm', { locale: ru })}
                </span>
                <button 
                  onClick={() => {
                    setStartValue(toLocalISO(record.start_time));
                    setIsEditingStart(true);
                  }} 
                  style={iconBtnStyle}
                >✎</button>
              </div>
            )}
          </div>

          {/* Строка: Время окончания */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
            <span style={{ color: 'var(--color-text-muted)', minWidth: '120px' }}>Окончание:</span>
            
            {isEditingEnd ? (
              <div style={{ display: 'flex', gap: '0.5rem', flex: 1, justifyContent: 'flex-end' }}>
                <input 
                  type="datetime-local" 
                  value={endValue} 
                  onChange={e => setEndValue(e.target.value)}
                  style={inputStyle}
                />
                <button onClick={() => handleSave('end')} style={smallBtnStyle}>✓</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: 1, justifyContent: 'flex-end' }}>
                <span style={{ color: record.end_time ? 'var(--color-text-main)' : 'var(--color-accent)' }}>
                  {record.end_time 
                    ? format(new Date(record.end_time), 'dd MMM yyyy, HH:mm', { locale: ru })
                    : 'В процессе...'}
                </span>
                <button 
                  onClick={() => {
                    setEndValue(toLocalISO(record.end_time));
                    setIsEditingEnd(true);
                  }} 
                  style={iconBtnStyle}
                >✎</button>
              </div>
            )}
          </div>

        </div>

        {/* Кнопки действий */}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button onClick={handleDelete} disabled={deleteMutation.isPending} style={{ ...btnSecondaryStyle, borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}>
            {deleteMutation.isPending ? 'Удаление...' : 'Удалить запись'}
          </button>
          
          {/* Добавляем кнопку редактирования */}
          <button onClick={() => setIsEditing(true)} style={{ ...btnSecondaryStyle, background: 'var(--color-accent)', border: 'none', color: '#fff' }}>
            Редактировать
          </button>
      </div>

      </div>

       {isEditing && (
        <EditRecordModal 
          record={record} 
          onClose={() => setIsEditing(false)} 
        />
      )}
      
    </div>
  );
}

// Стили
const inputStyle = {
  background: 'var(--color-bg-input)', border: '1px solid var(--color-border)',
  color: 'var(--color-text-main)', padding: '0.5rem', borderRadius: '6px',
  outline: 'none', colorScheme: 'dark' as const
};

const smallBtnStyle = {
  background: 'var(--color-accent)', border: 'none', color: '#fff',
  borderRadius: '6px', padding: '0 0.75rem', cursor: 'pointer', fontWeight: 'bold'
};

const iconBtnStyle = {
  background: 'transparent', border: '1px solid var(--color-border)',
  color: 'var(--color-text-muted)', borderRadius: '4px', cursor: 'pointer',
  padding: '0.2rem 0.5rem', fontSize: '1rem'
};
const btnSecondaryStyle = { padding: '0.75rem 1.5rem', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '8px', cursor: 'pointer' };
