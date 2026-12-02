import type { ReactNode } from 'react';

interface LayoutProps {
  title?: string;
  showHeader?: boolean;
  children: ReactNode;
}

export function Layout({ title, showHeader = true, children }: LayoutProps) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      width: '100%',
      background: 'var(--color-bg-main)',
      overflow: 'hidden'
    }}>
      
      {/* ШАПКА */}
      {showHeader && title && (
        <header style={{
          background: 'var(--color-accent-muted)',
          padding: '1.5rem 2rem',
          borderBottom: '1px solid var(--color-accent)',
          flexShrink: 0,
          // Прилегает вплотную к верху, слева и справа
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <h1 style={{ margin: 0, color: '#fff', fontSize: '2rem' }}>
            {title}
          </h1>
        </header>
      )}

      {/* КОНТЕНТ СТРАНИЦЫ */}
      <main style={{
        flex: 1,
        overflow: 'auto', // Скролл только внутри контента
        padding: '2rem',  // Отступ для самого контента
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {children}
      </main>

    </div>
  );
}