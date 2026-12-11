import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateRecord } from '../../shared/api/records';
import type { Record as RecordItem } from '../../shared/types/api';

interface EditRecordModalProps {
  record: RecordItem | null;
  onClose: () => void;
}

export function EditRecordModal({ record, onClose }: EditRecordModalProps) {
  const queryClient = useQueryClient();
  
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Заполняем поля при открытии
  useEffect(() => {
    if (record) {
      // Преобразуем ISO в формат для input type="datetime-local" (YYYY-MM-DDThh:mm)
      setStartTime(record.start_time ? record.start_time.slice(0, 16) : '');
      setEndTime(record.end_time ? record.end_time.slice(0, 16) : '');
      setError(null);
    }
  }, [record]);

  const updateMutation = useMutation({
    mutationFn: updateRecord,
    onSuccess: () => {
      // Обновляем кэш записей, чтобы UI сразу подхватил изменения
      queryClient.invalidateQueries({ queryKey: ['records'] });
      onClose();
    },
    onError: () => {
      setError('Не удалось сохранить изменения. Попробуйте еще раз.');
    }
  });

  if (!record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!startTime) {
      setError('Время начала обязательно');
      return;
    }

    if (endTime && new Date(endTime) < new Date(startTime)) {
      setError('Время окончания не может быть раньше времени начала');
      return;
    }

    // Отправляем на бэкенд. Преобразуем локальное время в ISO (UTC)
    updateMutation.mutate({
      id: record.id,
      start_time: new Date(startTime).toISOString(),
      end_time: endTime ? new Date(endTime).toISOString() : null, 
    });
  };

  return (
    <div style={{
      position: 'fixed', 
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.6)', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      zIndex: 1100
    }}>
      <div style={{
        background: 'var(--color-bg-panel)', 
        padding: '2rem', 
        borderRadius: '12px',
        width: '100%', 
        maxWidth: '400px', 
        border: '1px solid var(--color-border)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--color-text-main)' }}>
          Редактировать запись
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div>
            <label style={labelStyle}>Время начала *</label>
            <input 
              type="datetime-local" 
              value={startTime} 
              onChange={(e) => setStartTime(e.target.value)} 
              style={{ ...inputStyle, colorScheme: 'dark' }} 
              required 
            />
          </div>

          <div>
            <label style={labelStyle}>Время окончания</label>
            <input 
              type="datetime-local" 
              value={endTime} 
              onChange={(e) => setEndTime(e.target.value)} 
              style={{ ...inputStyle, colorScheme: 'dark' }} 
            />
            <small style={{ color: 'var(--color-text-muted)', display: 'block', marginTop: '0.25rem' }}>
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
            <button 
              type="submit" 
              disabled={updateMutation.isPending || !startTime} 
              style={{ 
                ...btnPrimaryStyle, 
                background: startTime ? 'var(--color-accent)' : 'var(--color-bg-input)',
                cursor: startTime ? 'pointer' : 'not-allowed'
              }}
            >
              {updateMutation.isPending ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

const labelStyle = { 
  display: 'block', 
  color: 'var(--color-text-muted)', 
  marginBottom: '0.5rem', 
  fontSize: '0.9rem' 
};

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