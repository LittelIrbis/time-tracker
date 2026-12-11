import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteRecord, getRecords } from '../../shared/api/records';
import type { Record as RecordItem, Task, Project } from '../../shared/types/api';
import { EditRecordModal } from './EditRecordModal';

import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface RecordDetailsModalProps {
  record: RecordItem | null;
  task?: Task;
  project?: Project;
  onClose: () => void;
}

// Переименовываем входящий пропс в initialRecord, чтобы не путаться
export function RecordDetailsModal({ record: initialRecord, task, project, onClose }: RecordDetailsModalProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  // 1. Подтягиваем все записи из кэша
  const { data: allRecords = [] } = useQuery({ queryKey: ['records'], queryFn: getRecords });

  // 2. Находим нашу запись по ID. Если она обновилась в кэше, мы берем новую версию.
  const record = allRecords.find(r => r.id === initialRecord?.id) || initialRecord;

  const deleteMutation = useMutation({
    mutationFn: deleteRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      onClose();
    },
  });

  if (!record) return null;

  const handleDelete = () => {
    deleteMutation.mutate(record.id);
  };

  return (
    <>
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-main)' }}>
                  {task?.name || 'Неизвестная задача'}
                </h2>
                
                {/* Карандаш в шапке */}
                <button 
                  onClick={() => setIsEditing(true)} 
                  style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: '1.2rem' }} 
                  title="Редактировать запись"
                >
                  ✎
                </button>
              </div>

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
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Начало:</span>
              <span style={{ color: 'var(--color-text-main)' }}>
                {format(new Date(record.start_time), 'dd MMM yyyy, HH:mm', { locale: ru })}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Окончание:</span>
              <span style={{ color: record.end_time ? 'var(--color-text-main)' : 'var(--color-accent)' }}>
                {record.end_time 
                  ? format(new Date(record.end_time), 'dd MMM yyyy, HH:mm', { locale: ru })
                  : 'В процессе...'}
              </span>
            </div>

          </div>

          {/* Кнопки действий */}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={handleDelete} disabled={deleteMutation.isPending} style={{ ...btnSecondaryStyle, borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}>
              {deleteMutation.isPending ? 'Удаление...' : 'Удалить запись'}
            </button>
            
            <button onClick={() => setIsEditing(true)} style={{ ...btnSecondaryStyle, background: 'var(--color-accent)', border: 'none', color: '#fff' }}>
              Редактировать
            </button>
          </div>

        </div>
      </div>

      {/* модалка редактирования */}
      {isEditing && (
        <EditRecordModal 
          record={record} 
          onClose={() => setIsEditing(false)} 
        />
      )}
    </>
  );
}

const btnSecondaryStyle = { 
  padding: '0.75rem 1.5rem', 
  background: 'transparent', 
  border: '1px solid var(--color-border)', 
  borderRadius: '8px', 
  cursor: 'pointer' 
};