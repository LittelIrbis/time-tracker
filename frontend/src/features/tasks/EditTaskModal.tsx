import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getOrCreateDefaultProject } from '../../shared/utils/defaultProject';

import { updateTask } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';
import type { Task } from '../../shared/types/api';
import { TagSelector } from '../../shared/ui/TagSelector';

interface EditTaskModalProps {
  task: Task | null;
  onClose: () => void;
}

export function EditTaskModal({ task, onClose }: EditTaskModalProps) {
  const queryClient = useQueryClient();
  
  const [name, setName] = useState('');
  const [projectId, setProjectId] = useState<string>('');
  const [deadline, setDeadline] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  // Заполнение формы данными
  useEffect(() => {
    if (task) {
      setName(task.name);
      setProjectId(task.project_id ? String(task.project_id) : '');
      setDeadline(task.planned_until ? task.planned_until.slice(0, 16) : '');
    }
  }, [task]);

  useEffect(() => {
    if (task) {
      setName(task.name);
      setProjectId(task.project_id ? String(task.project_id) : '');
      setDeadline(task.planned_until ? task.planned_until.slice(0, 16) : '');
      setSelectedTagIds(task.tags?.map(t => t.id) || []);
    }
  }, [task]);

  const updateMutation = useMutation({
    mutationFn: updateTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project-stats'] });
      onClose();
    },
  });

  if (!task) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let finalProjectId: number | null = projectId ? Number(projectId) : null;

    if (!finalProjectId) {
      try {
        const defaultProject = await getOrCreateDefaultProject();
        finalProjectId = defaultProject.id;
      } catch (error) {
        console.error("Не удалось получить дефолтный проект", error);
        return;
      }
    }

    updateMutation.mutate({
      id: task.id,
      new_name: name.trim(),
      new_project_id: finalProjectId, // <--- Отправляем ID дефолтного проекта
      new_planned_until: deadline ? new Date(deadline).toISOString() : null,
      new_tag_ids: selectedTagIds,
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
      zIndex: 1100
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
          Редактировать задачу
        </h2>

        <form onSubmit={handleSubmit} style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '1rem' 
        }}>
          
          <div>
            <label style={labelStyle}>
              Название
            </label>

            <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
          </div>

          <div>
            <label style={labelStyle}>Проект</label>

            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} style={inputStyle}>
              
              <option value="">
                Без проекта
              </option>

              {projects.map(p => (
                <option 
                key={p.id} value={p.id}>{p.name}
                </option>
              ))}
            </select>

          </div>
          
          <div>
            <label style={labelStyle}>Теги</label>
            <TagSelector selectedIds={selectedTagIds} onChange={setSelectedTagIds} />
          </div>

          <div>
            <label style={labelStyle}>Дедлайн</label>

            <input 
              type="datetime-local" 
              value={deadline} 
              onChange={(e) => setDeadline(e.target.value)} 
              style={{ ...inputStyle, colorScheme: 'dark' }} 
            />

          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>

            <button type="button" onClick={onClose} style={btnSecondaryStyle}>
              Отмена
            </button>

            <button type="submit" disabled={updateMutation.isPending || !name.trim()} 
              style={{ ...btnPrimaryStyle, background: name.trim() ? 'var(--color-accent)' : 'var(--color-bg-input)' }}>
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
