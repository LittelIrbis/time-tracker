import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import type { Tag } from '../shared/types/api';
import { getTags } from '../shared/api/tags';
import { CreateTagModal } from '../features/tags/CreateTagModal';
import { TagDetailsModal } from '../features/tags/TagDetailsModal';

import { Layout } from '../app/Layout';


export function TagsPage() {
  const [sortAsc, setSortAsc] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<Tag | null>(null);

  const { data: tags = [], isLoading } = useQuery({ queryKey: ['tags'], queryFn: getTags });

  const sortedTags = useMemo(() => {
    return [...tags].sort((a, b) => {
      const valA = a.name.toLowerCase();
      const valB = b.name.toLowerCase();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [tags, sortAsc]);

  if (isLoading) return <Layout title="Теги"><p style={{ color: 'var(--color-text-main)' }}>Загрузка...</p></Layout>;

  return (
    <Layout title="Теги">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Панель сортировки */}
        <div style={{ 
          display: 'flex', gap: '1rem', 
          alignItems: 'center', background: 'var(--color-bg-panel)', 
          padding: '1rem', borderRadius: '8px', border: '1px solid var(--color-border)' 
        }}>
          <button onClick={() => setSortAsc(!sortAsc)} style={btnStyle}>
            {sortAsc ? '↑' : '↓'} По названию
          </button>
        </div>

        {/* Сетка*/}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: '1fr 1fr',
          gap: '1rem' 
        }}>
          
          {/* Карточка "Новый тег"*/}
          <div 
            onClick={() => setIsCreateOpen(true)}
            style={{
              gridColumn: '1 / -1',
              background: 'transparent',
              border: '2px dashed var(--color-accent-muted)',
              borderRadius: '8px',
              padding: '1.5rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(124, 77, 255, 0.05)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <div style={{
              width: '32px', height: '32px',
              borderRadius: '6px',
              border: '2px solid var(--color-accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-accent)', fontSize: '1.2rem'
            }}>
              +
            </div>
            <span style={{ color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Новый тег</span>
          </div>

          {/* Карточки тегов */}
          {sortedTags.map(tag => (
            <div 
              key={tag.id} 
              onClick={() => setSelectedTag(tag)}
              style={{
                background: 'var(--color-bg-panel)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                cursor: 'pointer',
                transition: 'transform 0.1s, background 0.2s',
                minHeight: '80px'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.background = 'var(--color-bg-panel)'; }}
            >
              <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: tag.color }} />
              <span style={{ color: 'var(--color-text-main)', fontSize: '1.1rem', fontWeight: 500 }}>{tag.name}</span>
            </div>
          ))}
          
          {sortedTags.length === 0 && (
            <p style={{ color: 'var(--color-text-muted)', gridColumn: '1 / -1', textAlign: 'center' }}>Тегов пока нет</p>
          )}
        </div>

      </div>

      {/* Модалки */}
      <CreateTagModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <TagDetailsModal tag={selectedTag} onClose={() => setSelectedTag(null)} />
    </Layout>
  );
}

const btnStyle = {
  background: 'var(--color-bg-input)', 
  border: '1px solid var(--color-border)', 
  color: 'var(--color-text-main)', 
  padding: '0.6rem 1.2rem', 
  borderRadius: '8px', 
  cursor: 'pointer'
};
