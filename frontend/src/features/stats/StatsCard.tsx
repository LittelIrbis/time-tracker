import { useQuery } from '@tanstack/react-query';
import { getRecords } from '../../shared/api/records';
import { getTasks } from '../../shared/api/tasks';
import { getProjects } from '../../shared/api/projects';
import { isToday } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export function StatsCard() {
  const { data: records = [] } = useQuery({ queryKey: ['records'], queryFn: getRecords });
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  const todayRecords = records.filter(r => isToday(new Date(r.start_time)));

  let totalSeconds = 0;
  const taskTimeMap: Record<string, { name: string, seconds: number, color: string }> = {};

  todayRecords.forEach(record => {
    const start = new Date(record.start_time).getTime();
    const end = record.end_time ? new Date(record.end_time).getTime() : new Date().getTime();
    const duration = Math.floor((end - start) / 1000);
    
    totalSeconds += duration;

    const task = tasks.find(t => t.id === record.task_id);
    if (!task) return;

    const project = projects.find(p => p.id === task.project_id);
    
    // --- ЛОГИКА ЦВЕТА ---
    // Если есть проект, берем его цвет. Если нет — берем основной фиолетовый цвет из темы.
    const color = project?.color || 'var(--color-accent)';

    if (!taskTimeMap[task.name]) {
      taskTimeMap[task.name] = { name: task.name, seconds: 0, color };
    }
    taskTimeMap[task.name].seconds += duration;
  });

  const chartData = Object.values(taskTimeMap).sort((a, b) => b.seconds - a.seconds);

  const formatTotalTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (h > 0) return `${h}ч ${m}м`;
    return `${m}м`;
  };

  const formatTaskTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div style={{ 
      background: 'var(--color-bg-panel)', 
      border: '3px solid var(--color-accent-muted)', 
      borderRadius: '12px',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',      
      overflow: 'hidden',
    }}>
      
      {/* ШАПКА */}
      <div style={{ 
        background: 'var(--color-accent-muted)', 
        padding: '1rem 1.5rem', 
        borderBottom: '1px solid var(--color-accent)',
        flexShrink: 0
      }}>
        <h2 style={{ margin: 0, color: '#fff', fontSize: '1.2rem' }}>Сегодня</h2>
      </div>

      {/* КОНТЕНТ */}
      <div style={{ 
        display: 'flex', 
        flex: 1, 
        padding: '1rem', 
        gap: '1.5rem', // Расстояние между графиком и списком
        minHeight: 0,
        alignItems: 'center' // Центрируем по вертикали
      }}>
        
        {/* ЛЕВАЯ ЧАСТЬ (Диаграмма) - фиксированная ширина */}
        <div style={{ 
          width: '200px', // <--- Фиксированная ширина для прижатия влево
          height: '200px', 
          flexShrink: 0 
        }}>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={chartData} 
                  dataKey="seconds" 
                  nameKey="name" 
                  cx="50%" cy="50%" 
                  outerRadius="90%" 
                  stroke="var(--color-bg-panel)" 
                  strokeWidth={2}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => formatTaskTime(Number(value))}
                  contentStyle={{ background: 'var(--color-bg-input)', border: 'none', borderRadius: '8px', color: '#fff' }} 
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ 
              width: '100%', 
              height: '100%', 
              borderRadius: '50%', 
              border: '2px dashed var(--color-border)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              color: 'var(--color-text-muted)',
              fontSize: '0.9rem'
            }}>
              Нет данных
            </div>
          )}
        </div>

        {/* ПРАВАЯ ЧАСТЬ (Сумма и Список) */}
        <div style={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: 'column', 
          minWidth: 0, // <--- Важно, чтобы flex-элемент мог сжиматься
          height: '100%' 
        }}>
          
          <div style={{ marginBottom: '1rem', flexShrink: 0 }}>
            <h3 style={{ margin: 0, color: 'var(--color-text-main)', fontSize: '1rem', fontWeight: 500 }}>
              Всего за сегодня:
            </h3>
            <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--color-accent)' }}>
              {formatTotalTime(totalSeconds)}
            </div>
          </div>

          {/* СПИСОК ЗАДАЧ */}
          <div style={{ 
            flex: 1, 
            overflowY: 'auto', 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '0.5rem',
            scrollbarColor: 'var(--color-border) transparent',
            scrollbarWidth: 'thin',
            paddingRight: '0.5rem'
          }}>
            {chartData.map(item => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                
                {/* Текст с обрезкой (чтобы не расползался) */}
                <span style={{ 
                  color: 'var(--color-text-main)', 
                  maxWidth: '250px', 
                  fontSize: '0.9rem', 
                  whiteSpace: 'nowrap', 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis' // <--- Добавляет троеточие
                }}>
                  {item.name}
                </span>
                
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  {formatTaskTime(item.seconds)}
                </span>
              </div>
            ))}
            {chartData.length === 0 && (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: 0 }}>Начни работу, чтобы увидеть статистику.</p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}