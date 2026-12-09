import { useState, useEffect } from 'react'; // <--- Добавили useEffect
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTask } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProjectId?: number | null; // <--- Добавили пропс
}

// <--- Добавили initialProjectId в параметры функции
export function CreateTaskModal({ isOpen, onClose, initialProjectId }: CreateTaskModalProps) {
  const queryClient = useQueryClient();
  
  // Состояния формы
  const [name, setName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [projectId, setProjectId] = useState<string>(initialProjectId ? String(initialProjectId) : '');

  // Эффект для обновления projectId, если модалка открылась с новым initialProjectId
  useEffect(() => {
    if (isOpen) {
      setProjectId(initialProjectId ? String(initialProjectId) : '');
    }
  }, [isOpen, initialProjectId]);

  // Загружаем проекты для выпадающего списка
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  const createMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats'] }); // Обновляем статистику проекта
      
      // Очищаем форму
      setName('');
      setProjectId('');
      setDeadline('');
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createMutation.mutate({
      name: name.trim(),
      start: new Date().toISOString(),
      end: null,
      project_id: projectId ? Number(projectId) : null,
      planned_until: deadline ? new Date(deadline).toISOString() : null,
    });
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: 'var(--color-bg-panel)', padding: '2rem', borderRadius: '12px',
        width: '100%', maxWidth: '450px', border: '1px solid var(--color-border)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--color-text-main)' }}>
          Новая задача
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Название */}
          <div>
            <label style={labelStyle}>Название *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Что нужно сделать?"
              autoFocus
              style={inputStyle}
            />
          </div>

          {/* Проект */}
          <div>
            <label style={labelStyle}>Проект</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              style={inputStyle}
            >
              <option value="">Без проекта</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Дедлайн */}
          <div>
            <label style={labelStyle}>Дедлайн</label>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              style={{ ...inputStyle, colorScheme: 'dark' }}
            />
          </div>

          {/* Ошибка */}
          {createMutation.isError && (
            <p style={{ color: 'var(--color-danger)', margin: 0, fontSize: '0.9rem' }}>
              Не удалось создать задачу
            </p>
          )}

          {/* Кнопки */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" onClick={onClose} style={btnSecondaryStyle}>
              Отмена
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || !name.trim()}
              style={{
                ...btnPrimaryStyle,
                background: name.trim() ? 'var(--color-accent)' : 'var(--color-bg-input)',
                cursor: name.trim() ? 'pointer' : 'not-allowed',
              }}
            >
              {createMutation.isPending ? 'Создание...' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Вспомогательные стили
const labelStyle = { display: 'block', color: 'var(--color-text-muted)', marginBottom: '0.5rem', fontSize: '0.9rem' };
const inputStyle = {
  width: '100%', padding: '0.75rem', background: 'var(--color-bg-input)',
  border: '1px solid var(--color-border)', borderRadius: '8px',
  color: 'var(--color-text-main)', boxSizing: 'border-box' as const
};
const btnSecondaryStyle = {
  padding: '0.75rem 1.5rem', background: 'transparent', border: '1px solid var(--color-border)',
  borderRadius: '8px', color: 'var(--color-text-main)', cursor: 'pointer'
};
const btnPrimaryStyle = {
  padding: '0.75rem 1.5rem', border: 'none', borderRadius: '8px',
  color: '#fff', fontWeight: 600
};