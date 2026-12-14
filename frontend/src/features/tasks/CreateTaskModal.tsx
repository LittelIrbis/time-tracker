import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getOrCreateDefaultProject } from '../../shared/utils/defaultProject';

import { createTask } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';
import { getTags } from '../../shared/api/tags';
import { TagSelector } from '../../shared/ui/TagSelector';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProjectId?: number | null;
}

export function CreateTaskModal({ isOpen, onClose, initialProjectId }: CreateTaskModalProps) {
  const queryClient = useQueryClient();
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: getTags });
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  
  // Состояния формы
  const [name, setName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [projectId, setProjectId] = useState<string>(initialProjectId ? String(initialProjectId) : '');
  
  const toggleTag = (tagId: number) => {
    setSelectedTagIds(prev => 
      prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]
    );
  };


  // Обновление информации
  useEffect(() => {
    if (isOpen) {
      setProjectId(initialProjectId ? String(initialProjectId) : '');
    }
  }, [isOpen, initialProjectId]);

  // Загрузка проектов для выпадающего списка
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  const createMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats'] });
      
      // Очистка формы
      setName('');
      setProjectId('');
      setDeadline('');
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let finalProjectId: number | null = projectId ? Number(projectId) : null;

    // Если проект не выбран — ищем или создаем "Без проекта"
    if (!finalProjectId) {
      try {
        const defaultProject = await getOrCreateDefaultProject();
        finalProjectId = defaultProject.id;
      } catch (error) {
        console.error("Не удалось получить дефолтный проект", error);
        // Если не удалось, можно либо прервать создание, либо отправить null (зависит от логики бэка)
        return; 
      }
    }
    createMutation.mutate({
      name: name.trim(),
      start: new Date().toISOString(),
      end: null,
      project_id: finalProjectId,
      planned_until: deadline ? new Date(deadline).toISOString() : null,
      tag_ids: selectedTagIds,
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
        border: '1px solid var(--color-border)',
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

          <div>
            <label style={labelStyle}>Теги</label>
            <TagSelector selectedIds={selectedTagIds} onChange={setSelectedTagIds} />
          </div>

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

// Стили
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
  fontWeight: 600
};
