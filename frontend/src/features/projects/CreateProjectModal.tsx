import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createProject } from '../../shared/api/projects';


interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateProjectModal({ isOpen, onClose }: CreateProjectModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#7c4dff');
  const [deadline, setDeadline] = useState('');
  const createMutation = useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setName('');
      setDescription('');
      setColor('#7c4dff');
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const default_deadline = deadline ? new Date(deadline).toISOString() : null;

    createMutation.mutate({
      name: name.trim(),
      description: description.trim() || null,
      color,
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
      zIndex: 1000,
    }}>

      {/* окно */}
      <div style={{
        background: 'var(--color-bg-panel)',
        padding: '2rem',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '400px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        border: '1px solid var(--color-border)',
      }}>

        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--color-text-main)' }}>
          Новый проект
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Название */}
          <div>

            <label style={{ 
              display: 'block', 
              color: 'var(--color-text-muted)', 
              marginBottom: '0.5rem', 
              fontSize: '0.9rem' 
            }}>
              Название
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Дизайн лендинга"
              autoFocus
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--color-bg-input)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text-main)',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Описание */}
          <div>
            <label style={{ display: 'block', color: 'var(--color-text-muted)', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
              Описание
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Краткое описание проекта"
              rows={3}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--color-bg-input)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text-main)',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Цвет */}
          <div>
            <label style={{ display: 'block', color: 'var(--color-text-muted)', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
              Цвет проекта
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                style={{
                  width: '50px',
                  height: '40px',
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              />
              <span style={{ color: 'var(--color-text-main)' }}>{color}</span>
            </div>
          </div>

          {/* Ошибка */}
          {createMutation.isError && (
            <p style={{ color: 'var(--color-danger)', margin: 0, fontSize: '0.9rem' }}>
              Не удалось создать проект
            </p>
          )}

          {/* Кнопки */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'transparent',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text-main)',
                cursor: 'pointer',
              }}
            >
              Отмена
            </button>

            <button
              type="submit"
              disabled={createMutation.isPending || !name.trim()}
              style={{
                padding: '0.75rem 1.5rem',
                background: name.trim() ? 'var(--color-accent)' : 'var(--color-bg-input)',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                cursor: name.trim() ? 'pointer' : 'not-allowed',
                fontWeight: 600,
              }}
            >
              {createMutation.isPending ? 'Создание...' : 'Создать'}
            </button>

          </div>

            {/*Дедлайн */}
          <div>
            <label style={{ display: 'block', color: 'var(--color-text-muted)', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
              Дедлайн (по умолчанию для задач)
            </label>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--color-bg-input)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text-main)',
                boxSizing: 'border-box',
                colorScheme: 'dark',
              }}
            />
          </div>

        </form>
      </div>
    </div>
  );
}
