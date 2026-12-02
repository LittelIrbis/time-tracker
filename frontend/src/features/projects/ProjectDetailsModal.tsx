import type { Project } from '../../shared/types/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface ProjectDetailsModalProps {
  project: Project | null; // null = окно закрыто
  onClose: () => void;
}

export function ProjectDetailsModal({ project, onClose }: ProjectDetailsModalProps) {
  if (!project) return null;

  // Заглушки для статистики (позже заменим на реальные данные)
  const totalTasks = 10; 
  const completedTasks = 2;
  const progressPercent = Math.round((completedTasks / totalTasks) * 100);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: 'var(--color-bg-panel)', padding: '2rem', borderRadius: '12px',
        width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto',
        border: '1px solid var(--color-border)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        
        {/* Шапка окна */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: project.color }} />
            <h2 style={{ margin: 0, color: 'var(--color-text-main)' }}>{project.name}</h2>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
        </div>

        {/* Описание */}
        <p style={{ color: 'var(--color-text-main)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
          {project.description || 'Описание отсутствует'}
        </p>

        {/* Статистика задач */}
        <div style={{ background: 'var(--color-bg-input)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Статистика задач</h3>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>
            <span>Выполнено: {completedTasks} / {totalTasks}</span>
            <span>{progressPercent}%</span>
          </div>

          {/* Шкала выполнения */}
          <div style={{ width: '100%', height: '8px', background: 'var(--color-border)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ width: `${progressPercent}%`, height: '100%', background: project.color, transition: 'width 0.3s' }} />
          </div>
        </div>

        {/* Дедлайн */}
        <div style={{ background: 'var(--color-bg-input)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Дедлайн</h3>
          <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
            {project.default_deadline 
              ? `До ${format(new Date(project.default_deadline), 'dd MMMM yyyy, HH:mm', { locale: ru })}`
              : 'Не установлен'}
          </p>
        </div>

        {/* Список задач (заглушка) */}
        <div style={{ background: 'var(--color-bg-input)', padding: '1rem', borderRadius: '8px' }}>
          <h3 style={{ margin: '0 0 1rem 0', color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Задачи</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', textDecoration: 'line-through' }}>
              <input type="checkbox" checked readOnly /> Задача 1 (выполнена)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-main)' }}>
              <input type="checkbox" checked={false} readOnly /> Задача 2
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-main)' }}>
              <input type="checkbox" checked={false} readOnly /> Задача 3
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}