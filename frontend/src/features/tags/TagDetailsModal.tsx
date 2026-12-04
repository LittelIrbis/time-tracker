import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteTag } from '../../shared/api/tags';
import type { Tag } from '../../shared/types/api';

interface TagDetailsModalProps {
  tag: Tag | null;
  onClose: () => void;
}

export function TagDetailsModal({ tag, onClose }: TagDetailsModalProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      onClose();
    },
  });

  if (!tag) return null;

  const handleDelete = () => {
    if (window.confirm(`Удалить тег "${tag.name}"?`)) {
      deleteMutation.mutate(tag.id);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: 'var(--color-bg-panel)', padding: '2rem', borderRadius: '12px',
        width: '100%', maxWidth: '400px', border: '1px solid var(--color-border)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ width: 20, height: 20, borderRadius: '50%', background: tag.color }} />
            <h2 style={{ margin: 0, color: 'var(--color-text-main)' }}>{tag.name}</h2>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
          <button onClick={handleDelete} disabled={deleteMutation.isPending} style={{ ...btnSecondaryStyle, borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}>
            {deleteMutation.isPending ? 'Удаление...' : 'Удалить тег'}
          </button>
          <button onClick={onClose} style={{ ...btnSecondaryStyle, background: 'var(--color-accent)', border: 'none', color: '#fff' }}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}

const btnSecondaryStyle = { padding: '0.75rem 1.5rem', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '8px', cursor: 'pointer' };