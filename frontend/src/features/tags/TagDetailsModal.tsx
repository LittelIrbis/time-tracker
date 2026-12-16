import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { deleteTag, getTags } from '../../shared/api/tags';
import { EditTagModal } from './EditTagModal';
import type { Tag } from '../../shared/types/api';

interface TagDetailsModalProps {
  tag: Tag | null;
  onClose: () => void;
}

export function TagDetailsModal({ tag: initialTag, onClose }: TagDetailsModalProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  // Загрузка актуального списока тегов
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: getTags });
  const tag = tags.find(t => t.id === initialTag?.id) || initialTag;

  const deleteMutation = useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      onClose();
    },
  });

  if (!tag) return null;

  return (
    <>
      <div style={{
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.7)', 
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
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '1.5rem' 
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              
              <span style={{ width: 20, height: 20, borderRadius: '50%', background: tag.color }} />
              
              <h2 style={{ margin: 0, color: 'var(--color-text-main)' }}>{tag.name}</h2>
              
              {/* Кнопка-карандаш */}
              <button 
                onClick={() => setIsEditing(true)} 
                style={{ 
                  background: 'transparent', 
                  border: 'none', 
                  color: 'var(--color-text-muted)', 
                  cursor: 'pointer', 
                  fontSize: '1.2rem' 
                }} 
                title="Редактировать тег"
              >
                ✎
              </button>

            </div>
            <button onClick={onClose} 
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: 'var(--color-text-muted)', 
              fontSize: '1.5rem', 
              cursor: 'pointer' 
            }}>×</button>
          </div>

          {/* Кнопки*/}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
            <button 
              onClick={() => deleteMutation.mutate(tag.id)} 
              disabled={deleteMutation.isPending} 
              style={{ 
                padding: '0.75rem 1.5rem', 
                background: 'transparent', 
                border: '1px solid var(--color-danger)', 
                color: 'var(--color-danger)', 
                borderRadius: '8px', 
                cursor: 'pointer' 
              }}
            >
              {deleteMutation.isPending ? 'Удаление...' : 'Удалить тег'}
            </button>
            
            <button 
              onClick={() => setIsEditing(true)} 
              style={{ 
                padding: '0.75rem 1.5rem', 
                background: 'var(--color-accent)', 
                border: 'none', color: '#fff', 
                borderRadius: '8px', 
                cursor: 'pointer' 
              }}
            >
              Редактировать
            </button>
          </div>
        </div>
      </div>

      {/* модалка редактирования */}
      {isEditing && (
        <EditTagModal 
          tag={tag} 
          onClose={() => {
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ['tags'] });
          }} 
        />
      )}
    </>
  );
}
