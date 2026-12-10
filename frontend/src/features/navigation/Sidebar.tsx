import { NavLink } from 'react-router-dom';

// интерфейс пропсов
interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

// пропсы в функции
export function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  
  const linkStyle = ({ isActive }: { isActive: boolean }) => ({
    display: 'flex',
    alignItems: 'center',
    padding: isCollapsed ? '0.75rem' : '0.75rem 1rem',
    borderRadius: '8px',
    textDecoration: 'none',
    color: isActive ? 'var(--color-text-main)' : 'var(--color-text-muted)',
    background: isActive ? 'var(--color-accent-muted)' : 'transparent',
    transition: 'background 0.2s, color 0.2s, padding 0.3s',
    fontWeight: isActive ? 600 : 400,
    justifyContent: isCollapsed ? 'center' : 'flex-start',
    whiteSpace: 'nowrap',
    overflow: 'hidden'
  });

  return (
    <aside style={{
      width: isCollapsed ? '60px' : '240px',
      background: 'var(--color-bg-panel)',
      borderRight: '1px solid var(--color-border)',
      padding: isCollapsed ? '1.5rem 0.5rem' : '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      flexShrink: 0,
      transition: 'width 0.3s ease, padding 0.3s ease',
      overflow: 'hidden'
    }}>
      
      <h1 style={{ 
        color: 'var(--color-accent)', 
        fontSize: isCollapsed ? '1.2rem' : '1.5rem', 
        margin: '0 0 1rem 0',
        textAlign: isCollapsed ? 'center' : 'left',
        whiteSpace: 'nowrap'
      }}>
        {isCollapsed ? '⏱' : 'Time Tracker'}
      </h1>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>

        <NavLink to="/dashboard" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Главная</span>}
        </NavLink>

        <NavLink to="/statistics" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Статистика</span>}
        </NavLink>

        <NavLink to="/records" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Записи</span>}
        </NavLink>

        <NavLink to="/tasks" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Задачи</span>}
        </NavLink>

        <NavLink to="/projects" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Проекты</span>}
        </NavLink>

        <NavLink to="/tags" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Теги</span>}
        </NavLink>

        <NavLink to="/settings" style={linkStyle}>
          <span style={{ fontSize: '1.2rem' }}>o</span>
          {!isCollapsed && <span style={{ marginLeft: '0.75rem' }}>Настройки</span>}
        </NavLink>
        
      </nav>

      {/* Кнопка свернуть/развернуть */}
      <button
        onClick={onToggle}
        style={{
          background: 'transparent',
          border: '0px',
          color: 'var(--color-text-main)',
          padding: '0.5rem',
          borderRadius: '8px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'background 0.2s',
          marginTop: 'auto'
        }}
        title={isCollapsed ? 'Развернуть' : 'Свернуть'}
      >
        {isCollapsed ? '▶' : '◀'}
      </button>
    </aside>
  );
}
