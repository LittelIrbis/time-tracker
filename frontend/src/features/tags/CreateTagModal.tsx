import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createTag } from '../../shared/api/tags';

interface CreateTagModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateTagModal({ isOpen, onClose }: CreateTagModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#7c4dff');
  const createMutation = useMutation({
    mutationFn: createTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      setName('');
      setColor('#7c4dff');
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate({ name: name.trim(), color });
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
        maxWidth: '400px', 
        border: '1px solid var(--color-border)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--color-text-main)' }}>
          Новый тег
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>
              Название
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Важное"
              autoFocus
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Цвет тега</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                style={{ width: '50px', height: '40px', padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
              />
              <span style={{ color: 'var(--color-text-main)' }}>{color}</span>
            </div>
          </div>

          {createMutation.isError && (
            <p style={{ color: 'var(--color-danger)', margin: 0, fontSize: '0.9rem' }}>
              Не удалось создать тег
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" onClick={onClose} style={btnSecondaryStyle}>
              Отмена
            </button>

            <button
              type="submit"
              disabled={createMutation.isPending || !name.trim()}
              style={{ ...btnPrimaryStyle, background: name.trim() ? 'var(--color-accent)' : 'var(--color-bg-input)' }}
            >
              {createMutation.isPending ? 'Создание...' : 'Создать'}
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
