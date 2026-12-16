import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '../app/Layout';

import { getStats } from '../shared/api/stats';
import { getProjects } from '../shared/api/projects';
import { getTags } from '../shared/api/tags';
import { getTasks } from '../shared/api/tasks';
import { adjustColor } from '../shared/utils/colors';

import type { StatsPeriod, StatsGroupBy } from '../shared/types/api';
import { format, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import { 
  PieChart, Pie, Cell, 
  BarChart, Bar, XAxis, YAxis, Tooltip, 
  LineChart, Line, 
  ResponsiveContainer 
} from 'recharts';

const DEFAULT_COLORS = ['#7c4dff', '#26a69a', '#ff4081', '#ffb300', '#8d6e63', '#888888'];

export function StatisticsPage() {
  const [chartType, setChartType] = useState<'pie' | 'bar' | 'line'>('pie');
  const [period, setPeriod] = useState<StatsPeriod>('WEEK');
  const [displayBy, setDisplayBy] = useState<StatsGroupBy>('PROJECTS');
  const [isListExpanded, setIsListExpanded] = useState(false);
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  
  // Фильтры
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all'); // <--- Новое состояние

  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: getTags }); // <--- Загрузка тегов

  // Запрос к бэкенду с учетом всех фильтров
  const { data: statsResponse, isLoading } = useQuery({
    queryKey: ['stats', period, displayBy, selectedProject, selectedTag],
    queryFn: () => getStats(
      period, 
      displayBy, 
      selectedProject !== 'all' ? Number(selectedProject) : null,
      selectedTag !== 'all' ? Number(selectedTag) : null
    )
  });

  const stats = statsResponse?.stats;

  // Словарь цветов: Название -> Цвет
  const colorMap = useMemo(() => {
    const map: Record<string, string> = {};
    if (!stats?.total) return map;

    if (displayBy === 'PROJECTS') {
      stats.total.forEach((item, index) => {
        const color = item.color === '#000000' || !item.color 
          ? DEFAULT_COLORS[index % DEFAULT_COLORS.length] 
          : item.color;
        map[item.name] = color;
      });
    } else if (displayBy === 'TASKS') {
      // Для задач: группируем по проектам и даем оттенки
      const tasksByProject: Record<string, string[]> = {};
      stats.total.forEach(item => {
        const task = tasks.find(t => t.name === item.name);
        const projectId = task?.project_id || -1;
        if (!tasksByProject[projectId]) tasksByProject[projectId] = [];
        tasksByProject[projectId].push(item.name);
      });

      // Для каждого проекта берем базовый цвет и генерируем оттенки
      Object.entries(tasksByProject).forEach(([projectIdStr, taskNames]) => {
        const projectId = Number(projectIdStr);
        const project = projects.find(p => p.id === projectId);
        const baseColor = project?.color || '#7c4dff';

        taskNames.forEach((taskName, index) => {
          const shade = ((index % 5) - 2) * 10; 
          map[taskName] = adjustColor(baseColor, shade);
        });
      });
    } else {
      stats.total.forEach((item, index) => {
        const color = item.color === '#000000' || !item.color 
          ? DEFAULT_COLORS[index % DEFAULT_COLORS.length] 
          : item.color;
        map[item.name] = color;
      });
    }

    return map;
  }, [stats, displayBy, tasks, projects]);

  // Данные для круговой диаграммы
  const pieData = useMemo(() => {
    if (!stats?.total) return [];
    return stats.total
      .map((item, index) => ({
        ...item,
        value: Number((item.value * 60).toFixed(1)),
        color: colorMap[item.name] || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [stats, colorMap]);

  // Собираем ключи (названия проектов/задач) из всех дней
  const timelineKeys = useMemo(() => {
    if (!stats?.timeline) return [];
    const keys = new Set<string>();
    stats.timeline.forEach(day => {
      day.objects.forEach(obj => keys.add(obj.name));
    });
    return Array.from(keys);
  }, [stats]);

  // Данные для столбцовой и линейной диаграммы
  const timelineData = useMemo(() => {
    if (!stats?.timeline) return [];
    
    return stats.timeline.map(item => {
      const dateObj = parseISO(item.date);
      let label = '';
      if (period === 'DAY') label = format(dateObj, 'HH:mm');
      else if (period === 'WEEK') label = format(dateObj, 'EEEEEE', { locale: ru }); 
      else label = format(dateObj, 'dd.MM');

      const flatObjects: Record<string, number> = {};
      timelineKeys.forEach(key => {
        flatObjects[key] = 0;
      });

      item.objects.forEach(obj => {
        flatObjects[obj.name] = Number((obj.value * 60).toFixed(1));
      });

      return { label, ...flatObjects };
    });
  }, [stats, period, timelineKeys]);

  const visibleData = pieData.slice(0, 5);
  const fullListData = pieData;

  if (isLoading) return <Layout title="Статистика"><p style={{ color: 'var(--color-text-main)' }}>Загрузка...</p></Layout>;
  if (!stats) return <Layout title="Статистика"><p style={{ color: 'var(--color-text-main)' }}>Нет данных</p></Layout>;

  return (
    <Layout title="Статистика">
      <div style={{ display: 'flex', gap: '2rem', height: 'calc(100vh - 150px)' }}>
        
        {/* ЛЕВАЯ ЧАСТЬ (Графики) */}
        <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Панель управления */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '1.5rem', 
            background: 'var(--color-bg-panel)', 
            padding: '1rem 1.5rem', 
            borderRadius: '12px', 
            border: '1px solid var(--color-border)' 
          }}>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={() => setChartType('pie')} 
                style={{ ...squareBtnStyle, background: chartType === 'pie' ? 'var(--color-accent-muted)' : 'transparent' }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '3px solid var(--color-text-main)' }} />
              </button>
              <button onClick={() => setChartType('bar')} 
                style={{ ...squareBtnStyle, background: chartType === 'bar' ? 'var(--color-accent-muted)' : 'transparent' }}>
                 <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 24 }}>
                  <div style={{ width: 5, height: 12, background: 'var(--color-text-main)' }} />
                  <div style={{ width: 5, height: 20, background: 'var(--color-text-main)' }} />
                  <div style={{ width: 5, height: 15, background: 'var(--color-text-main)' }} />
                </div>
              </button>
              <button onClick={() => setChartType('line')} 
              style={{ ...squareBtnStyle, background: chartType === 'line' ? 'var(--color-accent-muted)' : 'transparent' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-main)" strokeWidth="3"><polyline points="3 17 9 11 13 15 21 7" /></svg>
              </button>
            </div>

            <select value={period} onChange={e => setPeriod(e.target.value as StatsPeriod)} style={{ ...selectStyle, width: 'auto', minWidth: '150px' }}>
              <option value="DAY">День</option>
              <option value="WEEK">Неделя</option>
              <option value="MONTH">Месяц</option>
              <option value="YEAR">Год</option>
            </select>
          </div>

          {/* ГРАФИК */}
          <div style={{ 
            flex: 1, background: 'var(--color-bg-panel)', borderRadius: '12px', 
            border: '1px solid var(--color-border)', padding: '1rem', display: 'flex', 
            alignItems: 'center', justifyContent: 'center', minHeight: '400px' 
          }}>
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'pie' ? (
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="80%" stroke="var(--color-accent-muted)" strokeWidth={3}>
                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => `${val} мин`} />
                </PieChart>
              ) : chartType === 'bar' ? (
                <BarChart data={timelineData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="white" tick={{ fontSize: 14, fill: 'var(--color-text-muted)' }} axisLine={true} tickLine={false} />
                  <YAxis stroke="var(--color-text-muted)" tick={{ fontSize: 14 }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.05)' }} formatter={(val: any) => `${val} мин`} />
                  {timelineKeys.map((key, i) => (
                    <Bar 
                      key={key} 
                      dataKey={key} 
                      stackId="a" 
                      fill={colorMap[key] || DEFAULT_COLORS[i % DEFAULT_COLORS.length]} 
                      radius={i === timelineKeys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} 
                    />
                  ))}
                </BarChart>
              ) : (
                <LineChart data={timelineData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <YAxis stroke="var(--color-text-muted)" tick={{ fontSize: 14 }} />
                  <XAxis dataKey="label" stroke="white" tick={{ fontSize: 14, fill: 'var(--color-text-muted)' }} axisLine={true} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => `${val} мин`} />
                  {timelineKeys.map((key, i) => (
                    <Line 
                      key={key} 
                      type="monotone" 
                      dataKey={key} 
                      stroke={colorMap[key] || DEFAULT_COLORS[i % DEFAULT_COLORS.length]} 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: colorMap[key] || DEFAULT_COLORS[i % DEFAULT_COLORS.length] }} 
                    />
                  ))}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* ПРАВАЯ ЧАСТЬ (Списки и фильтры) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {/* Основной выбор: Проекты / Задачи / Теги */}
            <select 
              value={displayBy} 
              onChange={e => setDisplayBy(e.target.value as StatsGroupBy)} 
              style={{ ...selectStyle, fontSize: '1.1rem', padding: '0.75rem 1rem' }}
            >
              <option value="PROJECTS">Проекты</option>
              <option value="TASKS">Задачи</option>
              <option value="TAGS">Теги</option>
            </select>
            
            {/* Дополнительные фильтры: Проект и Тег */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select 
                value={selectedProject} 
                onChange={e => setSelectedProject(e.target.value)} 
                style={{ ...selectStyle, flex: 1, fontSize: '0.9rem', padding: '0.5rem' }}
              >
                <option value="all">Все проекты</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>

              <select 
                value={selectedTag} 
                onChange={e => setSelectedTag(e.target.value)} 
                style={{ ...selectStyle, flex: 1, fontSize: '0.9rem', padding: '0.5rem' }}
              >
                <option value="all">Все теги</option>
                {tags.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ flex: 1, background: 'var(--color-bg-panel)', borderRadius: '12px', border: '1px solid var(--color-border)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
            {(isListExpanded ? fullListData : visibleData).map(item => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ width: 16, height: 16, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                <span style={{ color: 'var(--color-text-main)', flex: 1, fontSize: '1.1rem' }}>{item.name}</span>
                <span style={{ color: 'var(--color-text-muted)', fontSize: '1rem' }}>{item.value} мин</span>
              </div>
            ))}
            
            {fullListData.length > 5 && (
              <button onClick={() => setIsListExpanded(!isListExpanded)} style={{ ...selectStyle, marginTop: '0.5rem', background: 'var(--color-bg-input)', textAlign: 'center', fontSize: '1.1rem', padding: '0.75rem' }}>
                {isListExpanded ? '↑ Свернуть' : '↓ Показать все'}
              </button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

const squareBtnStyle = { 
  width: '65px', height: '65px', display: 'flex', 
  alignItems: 'center', justifyContent: 'center', 
  border: '2px solid var(--color-border)', 
  borderRadius: '12px', cursor: 'pointer', 
  transition: 'background 0.2s', 
  color: 'var(--color-text-main)', padding: 0 
};
const selectStyle = { 
  background: 'var(--color-bg-input)', 
  border: '1px solid var(--color-border)', 
  color: 'var(--color-text-main)', 
  padding: '0.75rem 1rem', 
  borderRadius: '8px', 
  outline: 'none', cursor: 'pointer', 
  width: '100%', fontSize: '1rem' 
};
const tooltipStyle = { 
  background: 'var(--color-bg-input)', 
  border: 'none', 
  borderRadius: '8px', 
  color: '#fff', 
  fontSize: '1rem' 
};
