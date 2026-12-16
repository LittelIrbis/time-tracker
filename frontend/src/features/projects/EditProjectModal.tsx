import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateProject } from '../../shared/api/projects';
import type { Project } from '../../shared/types/api';

interface EditProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export function EditProjectModal({ project, onClose }: EditProjectModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#7c4dff');
  const [deadline, setDeadline] = useState('');

  // Заполнение поля при открытии окна
  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description || '');
      setColor(project.color);
      setDeadline(project.default_deadline ? project.default_deadline.slice(0, 16) : '');
    }
  }, [project]);

    const updateMutation = useMutation({
    mutationFn: updateProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      onClose();
    },
  });

  if (!project) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !project) return;

    updateMutation.mutate({
      id: project.id,
      new_name: name.trim(),
      new_description: description.trim() || null,
      new_color: color,
      new_default_deadline: deadline ? new Date(deadline).toISOString() : null,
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
        maxWidth: '400px', 
        border: '1px solid var(--color-border)',
      }}>
        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--color-text-main)' }}>
          Редактировать проект
          </h2>

        <form onSubmit={handleSubmit} 
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Название */}
          <div>
            <label style={labelStyle}>Название *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
          </div>

          {/* Описание */}
          <div>
            <label style={labelStyle}>Описание</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={inputStyle} />
          </div>

          {/* Цвет */}
          <div>
            <label style={labelStyle}>
              Цвет проекта
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input type="color" value={color} 
                onChange={(e) => setColor(e.target.value)} 
                style={{ width: '50px', height: '40px', padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }} 
              />       
              <span style={{ color: 'var(--color-text-main)' }}>{color}</span>
            </div>

          </div>

          {/* Дедлайн */}
          <div>
            <label style={labelStyle}>
              Дедлайн (по умолчанию для задач)
            </label>
            <input type="datetime-local" value={deadline} 
              onChange={(e) => setDeadline(e.target.value)} style={{ ...inputStyle, colorScheme: 'dark' }} 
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
