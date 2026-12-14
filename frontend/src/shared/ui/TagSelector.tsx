import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTags } from '../../shared/api/tags';
import type { Tag } from '../types/api';

interface TagSelectorProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

export function TagSelector({ selectedIds, onChange }: TagSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: getTags });

  // Закрытие по клику вне
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Выбранные теги (объекты)
  const selectedTags = tags.filter(t => selectedIds.includes(t.id));

  // Теги для показа в выпадающем списке (не выбранные + фильтр по поиску)
  const availableTags = tags
    .filter(t => !selectedIds.includes(t.id))
    .filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  const toggleTag = (tagId: number) => {
    if (selectedIds.includes(tagId)) {
      onChange(selectedIds.filter(id => id !== tagId));
    } else {
      onChange([...selectedIds, tagId]);
    }
    setSearch('');
  };

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Поле с выбранными чипсами */}
      <div
        onClick={() => setIsOpen(true)}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          padding: '0.5rem',
          minHeight: '44px',
          background: 'var(--color-bg-input)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          cursor: 'pointer',
          alignItems: 'center',
        }}
      >
        {selectedTags.map(tag => (
          <div
            key={tag.id}
            onClick={(e) => { e.stopPropagation(); toggleTag(tag.id); }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: 'var(--color-accent-muted)',
              color: '#fff',
              padding: '0.2rem 0.5rem',
              borderRadius: '12px',
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
            title="Удалить тег"
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: tag.color }} />
            {tag.name}
            <span style={{ fontWeight: 'bold', marginLeft: '0.25rem' }}>×</span>
          </div>
        ))}
        {selectedTags.length === 0 && (
          <span style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Выберите теги...
          </span>
        )}
      </div>

      {/* Выпадающий список */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: '4px',
          background: 'var(--color-bg-input)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          zIndex: 20,
          maxHeight: '200px',
          overflowY: 'auto',
        }}>
          {/* Поле поиска */}
          <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--color-border)' }}>
            <input
              type="text"
              autoFocus
              placeholder="Поиск тега..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text-main)',
                outline: 'none',
                fontSize: '0.9rem',
              }}
            />
          </div>

          {/* Список доступных тегов */}
          {availableTags.length === 0 ? (
            <div style={{ 
                padding: '0.75rem', 
                color: 'var(--color-text-muted)', 
                fontSize: '0.9rem', 
                textAlign: 'center' 
            }}>
              Ничего не найдено
            </div>
          ) : (
            availableTags.map(tag => (
              <div
                key={tag.id}
                onClick={() => toggleTag(tag.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem 0.75rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--color-border)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: tag.color }} />
                <span style={{ color: 'var(--color-text-main)' }}>{tag.name}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
