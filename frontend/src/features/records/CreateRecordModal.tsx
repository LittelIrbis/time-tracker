import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getTasks } from '../../shared/api/tasks';

import { api } from '../../shared/api/client';
import type { Record as RecordItem } from '../../shared/types/api';

interface CreateRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateRecordModal({ isOpen, onClose }: CreateRecordModalProps) {
  const queryClient = useQueryClient();
  const [taskId, setTaskId] = useState<string>('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });

  // Мутация для создания записи
  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post<RecordItem>('/records/create', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setTaskId('');
      setStartTime('');
      setEndTime('');
      onClose();
    },
  });

  if (!isOpen) return null;

  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);

  if (!taskId || !startTime) {
    setError('Выберите задачу и укажите время начала');
    return;
  }

  if (endTime && new Date(endTime) < new Date(startTime)) {
    setError('Время окончания не может быть раньше времени начала');
    return;
  }

  createMutation.mutate({
    task_id: Number(taskId),
    start_time: new Date(startTime).toISOString(),
    end_time: endTime ? new Date(endTime).toISOString() : null,
  });
};

  

  return (
    <div style={{
      position: 'fixed', 
      top: 0, 
      left: 0, 
      right: 0, 
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.6)', 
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
        maxWidth: '450px', 
        border: '1px solid var(--color-border)'
      }}>
        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--color-text-main)' }}>Новая запись</h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Выбор задачи */}
          <div>
            <label style={labelStyle}>Задача *</label>
            <select value={taskId} onChange={(e) => setTaskId(e.target.value)} style={inputStyle} required>
              <option value="">Выберите задачу</option>
              {tasks.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Время начала */}
          <div>
            <label style={labelStyle}>Время начала *</label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              min={startTime}
              style={{ ...inputStyle, colorScheme: 'dark' }}
            />
          </div>

          {/* Время окончания */}
          <div>
            <label style={labelStyle}>Время окончания</label>
            <input 
              type="datetime-local" 
              value={endTime} 
              onChange={(e) => setEndTime(e.target.value)} 
              style={{ ...inputStyle, colorScheme: 'dark' }} 
            />
            <small style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem', display: 'block' }}>
              Оставьте пустым, если запись еще идет
            </small>
          </div>

          {error && (
            <p style={{ color: 'var(--color-danger)', fontSize: '0.9rem', margin: 0 }}>
              {error}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
            
            <button type="button" onClick={onClose} style={btnSecondaryStyle}>
              Отмена
            </button>
            
            <button type="submit" disabled={createMutation.isPending || !taskId || !startTime} 
              style={{ ...btnPrimaryStyle, 
              background: (taskId && startTime) ? 'var(--color-accent)' : 'var(--color-bg-input)' 
            }}>
              {createMutation.isPending ? 'Создание...' : 'Создать'}
            </button>

          </div>
        </form>
      </div>
    </div>
  );
}

const labelStyle = { display: 'block', color: 'var(--color-text-muted)', marginBottom: '0.5rem', fontSize: '0.9rem' };

const inputStyle = { 
  width: '100%', 
  padding: '0.75rem', 
  background: 'var(--color-bg-input)', 
  border: '1px solid var(--color-border)', 
  borderRadius: '8px', 
  color: 'var(--color-text-main)', 
  boxSizing: 'border-box' as const 
};

const btnSecondaryStyle = { 
  padding: '0.75rem 1.5rem', 
  background: 'transparent', 
  border: '1px solid var(--color-border)', 
  borderRadius: '8px', 
  color: 'var(--color-text-main)', 
  cursor: 'pointer' 
};

const btnPrimaryStyle = { 
  padding: '0.75rem 1.5rem', 
  border: 'none', 
  borderRadius: '8px', 
  color: '#fff', 
  fontWeight: 600, 
  cursor: 'pointer' 
};
