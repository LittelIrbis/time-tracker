import { useQuery } from '@tanstack/react-query';
import { getRecords } from '../../shared/api/records';
import { getTasks } from '../../shared/api/tasks';
import { getDayLabel } from '../../shared/utils/time';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

export function RecordsList() {
  // 1. Загружаем записи и задачи (чтобы брать названия)
  const { data: records = [], isLoading: isLoadingRecords } = useQuery({ 
    queryKey: ['records'], 
    queryFn: getRecords 
  });
  
  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery({ 
    queryKey: ['tasks'], 
    queryFn: getTasks 
  });

  if (isLoadingRecords || isLoadingTasks) return <p style={{ padding: '1rem' }}>Загрузка...</p>;

  // 2. Сортируем записи: новые сверху
  const sortedRecords = [...records].sort(
    (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
  );

  // 3. Группируем записи по дням (используем start_time для определения дня)
  const grouped: Record<string, typeof sortedRecords> = {};
  for (const record of sortedRecords) {
    const label = getDayLabel(record.start_time);
    if (!grouped[label]) grouped[label] = [];
    grouped[label].push(record);
  }

  // Вспомогательная функция для имени задачи по её ID
  const getTaskName = (taskId: number) => {
    return tasks.find(t => t.id === taskId)?.name || 'Неизвестная задача';
  };

  // Вспомогательная функция для форматирования длительности (Ч:ММ:СС)
  const formatDuration = (start: string, end: string | null) => {
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date(); // Если end=null, считаем до текущего момента
    const diff = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div style={{ 
      background: 'var(--color-bg-panel)', 
      border: '3px solid var(--color-accent-muted)', 
      borderRadius: '12px',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      height: '100%',      
      minHeight: '200px',
      width: '100%',
    }}>
      {/* Шапка */}
      <div style={{ 
        padding: '1rem 1.5rem', 
        borderBottom: '1px solid var(--color-border)',
        flexShrink: 0
      }}>
        <h2 style={{ margin: 0, color: 'var(--color-accent)', fontSize: '1.2rem' }}>
          Записи
        </h2>
      </div>

      {/* Список */}
      <div style={{ 
        overflowY: 'auto', 
        flex: 1,
        minHeight: 0,
        scrollbarColor: 'var(--color-border) transparent',
        scrollbarWidth: 'thin'
      }}>
        {sortedRecords.length === 0 ? (
          <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>
            Пока нет записей. Начни первую активность!
          </p>
        ) : (
          <div>
            {Object.entries(grouped).map(([dayLabel, dayRecords]) => (
              <div key={dayLabel}>
                {/* Заголовок дня */}
                <div style={{ 
                  padding: '0.5rem 1rem', 
                  background: 'var(--color-bg-input)', 
                  color: 'var(--color-text-muted)', 
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderBottom: '1px solid var(--color-border)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 1
                }}>
                  {dayLabel}
                </div>
                
                {/* Строки записей */}
                {dayRecords.map(record => (
                  <div key={record.id} style={{
                    display: 'grid',
                    gridTemplateColumns: '80px 1fr auto',
                    alignItems: 'center',
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid var(--color-border)',
                    gap: '1rem',
                    fontSize: '0.95rem',
                  }}>
                    {/* Время начала */}
                    <span style={{ color: 'var(--color-text-muted)' }}>
                      {format(new Date(record.start_time), 'HH:mm', { locale: ru })}
                    </span>

                    {/* Название задачи */}
                    <span style={{ fontWeight: record.end_time ? 400 : 600, color: 'var(--color-text-main)' }}>
                      {getTaskName(record.task_id)}
                      {/* Если запись активна (end_time === null), добавляем пульсирующую точку */}
                      {!record.end_time && (
                        <span style={{
                          display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                          background: 'var(--color-danger)', marginLeft: '0.5rem', animation: 'pulse 1.5s infinite'
                        }} title="Идёт сейчас" />
                      )}
                    </span>

                    {/* Длительность */}
                    <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--color-text-main)', fontWeight: record.end_time ? 400 : 600 }}>
                      {formatDuration(record.start_time, record.end_time)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}