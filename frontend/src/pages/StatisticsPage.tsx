import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '../app/Layout';
import { getStats } from '../shared/api/stats';
import { getProjects } from '../shared/api/projects';
import type { StatsPeriod, StatsGroupBy } from '../shared/types/api';
import { format, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import { 
  PieChart, Pie, Cell, 
  BarChart, Bar, XAxis, YAxis, Tooltip, 
  LineChart, Line, 
  ResponsiveContainer 
} from 'recharts';

// Дефолтные цвета на случай, если бэкенд не пришлет цвет
const DEFAULT_COLORS = ['#7c4dff', '#26a69a', '#ff4081', '#ffb300', '#8d6e63', '#888888'];

export function StatisticsPage() {
  // Состояния фильтров (значения должны совпадать с тем, что ждет бэкенд)
  const [chartType, setChartType] = useState<'pie' | 'bar' | 'line'>('pie');
  const [period, setPeriod] = useState<StatsPeriod>('WEEK');
  const [displayBy, setDisplayBy] = useState<StatsGroupBy>('PROJECTS');
  const [isListExpanded, setIsListExpanded] = useState(false);
  
  // Фильтры (пока заглушки для ID, в реальности нужно брать из getProjects/getTags)
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  // Загружаем проекты для фильтра
  const { data: projects = [] } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  // Загружаем статистику
  const { data: statsResponse, isLoading } = useQuery({
    queryKey: ['stats', period, displayBy, selectedProject, selectedTag],
    queryFn: () => getStats(
      period, 
      displayBy, 
      selectedProject !== 'all' ? Number(selectedProject) : null,
      selectedTag !== 'all' ? Number(selectedTag) : null
    ),
  });

  const stats = statsResponse?.stats;

  // Если статистика не загрузилась или вернулась ошибка
  if (isLoading) return <Layout title="Статистика"><p style={{ color: 'var(--color-text-main)' }}>Загрузка...</p></Layout>;
  if (!stats) return <Layout title="Статистика"><p style={{ color: 'var(--color-text-main)' }}>Ошибка загрузки статистики</p></Layout>;

  // --- ПОДГОТОВКА ДАННЫХ ДЛЯ ГРАФИКОВ ---
  
  // 1. Данные для пирога (total)
  const pieData = stats.total.map((item, index) => ({
    ...item,
    color: item.color === '#000000' ? DEFAULT_COLORS[index % DEFAULT_COLORS.length] : item.color, // Если бэкенд вернул черный (заглушку), меняем на цвет из палитры
  }));

  // 2. Данные для столбцов и линий (timeline)
  // Нам нужно превратить массив [{ date, objects: [{name, value}] }] 
  // в [{ label: "Пн", "Проект 1": 2.5, "Проект 2": 1.0 }]
  const formattedTimeline = stats.timeline.map(item => {
    const dateObj = parseISO(item.date);
    
    // Форматируем дату для оси X в зависимости от периода
    let label = '';
    if (period === 'DAY') label = format(dateObj, 'HH:mm');
    else if (period === 'WEEK') label = format(dateObj, 'EEEEEE', { locale: ru }); // Пн, Вт
    else label = format(dateObj, 'dd.MM'); // Для месяца и года

    // Превращаем массив objects в плоский объект { "Имя": значение }
    const flatObjects: Record<string, number> = {};
    item.objects.forEach(obj => {
      flatObjects[obj.name] = obj.value;
    });

    return { label, ...flatObjects };
  });

  // Получаем список всех уникальных имен (проектов/задач/тегов), чтобы построить графики
  const timelineKeys = stats.timeline[0]?.objects.map(o => o.name) || [];

  // Для списка справа
  const visibleData = pieData.slice(0, 5);
  const fullListData = pieData;


  return (
    <Layout title="Статистика">
      <div style={{ display: 'flex', gap: '2rem', height: 'calc(100vh - 150px)' }}>
        
        {/* ЛЕВАЯ ЧАСТЬ (Графики) */}
        <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Панель управления */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'var(--color-bg-panel)', padding: '1rem 1.5rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
            
            {/* Кнопки типа диаграммы */}
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={() => setChartType('pie')} style={{ ...squareBtnStyle, background: chartType === 'pie' ? 'var(--color-accent-muted)' : 'transparent' }}>
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '3px solid var(--color-text-main)' }} />
              </button>
              <button onClick={() => setChartType('bar')} style={{ ...squareBtnStyle, background: chartType === 'bar' ? 'var(--color-accent-muted)' : 'transparent' }}>
                 <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 24 }}>
                  <div style={{ width: 5, height: 12, background: 'var(--color-text-main)' }} />
                  <div style={{ width: 5, height: 20, background: 'var(--color-text-main)' }} />
                  <div style={{ width: 5, height: 15, background: 'var(--color-text-main)' }} />
                </div>
              </button>
              <button onClick={() => setChartType('line')} style={{ ...squareBtnStyle, background: chartType === 'line' ? 'var(--color-accent-muted)' : 'transparent' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-main)" strokeWidth="3"><polyline points="3 17 9 11 13 15 21 7" /></svg>
              </button>
            </div>

            {/* Выбор периода */}
            <select value={period} onChange={e => setPeriod(e.target.value as StatsPeriod)} style={{ ...selectStyle, width: 'auto', minWidth: '150px' }}>
              <option value="DAY">День</option>
              <option value="WEEK">Неделя</option>
              <option value="MONTH">Месяц</option>
              <option value="YEAR">Год</option>
            </select>
          </div>

          {/* ГРАФИК */}
          <div style={{ flex: 1, background: 'var(--color-bg-panel)', borderRadius: '12px', border: '1px solid var(--color-border)', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'pie' ? (
                <PieChart>
                  <Pie 
                    data={pieData} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius="80%" 
                    stroke="var(--color-accent-muted)"
                    strokeWidth={3} 
                  >
                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => `${val} ч`} />
                </PieChart>
              ) : chartType === 'bar' ? (
                <BarChart data={formattedTimeline} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="white" tick={{ fontSize: 14, fill: 'var(--color-text-muted)' }} axisLine={true} tickLine={false} />
                  <YAxis stroke="var(--color-text-muted)" tick={{ fontSize: 14 }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.05)' }} formatter={(val: any) => `${val} ч`} />
                  
                  {/* Динамически рендерим Bar для каждого ключа из timelineKeys */}
                  {timelineKeys.map((key, i) => (
                    <Bar key={key} dataKey={key} stackId="a" fill={DEFAULT_COLORS[i % DEFAULT_COLORS.length]} radius={i === timelineKeys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                  ))}
                </BarChart>
              ) : (
                <LineChart data={formattedTimeline} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <YAxis stroke="var(--color-text-muted)" tick={{ fontSize: 14 }} />
                  <XAxis dataKey="label" stroke="white" tick={{ fontSize: 14, fill: 'var(--color-text-muted)' }} axisLine={true} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => `${val} ч`} />
                  
                  {/* Динамически рендерим Line для каждого ключа */}
                  {timelineKeys.map((key, i) => (
                    <Line key={key} type="monotone" dataKey={key} stroke={DEFAULT_COLORS[i % DEFAULT_COLORS.length]} strokeWidth={3} dot={{ r: 4 }} />
                  ))}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* ПРАВАЯ ЧАСТЬ (Списки и фильтры) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Фильтры отображения */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <select value={displayBy} onChange={e => setDisplayBy(e.target.value as StatsGroupBy)} style={{ ...selectStyle, fontSize: '1.1rem', padding: '0.75rem 1rem' }}>
              <option value="PROJECTS">Проекты</option>
              <option value="TASKS">Задачи</option>
              <option value="TAGS">Теги</option>
            </select>
            
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)} style={{ ...selectStyle, flex: 1, fontSize: '1rem', padding: '0.5rem' }}>
                <option value="all">Все проекты</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select value={selectedTag} onChange={e => setSelectedTag(e.target.value)} style={{ ...selectStyle, flex: 1, fontSize: '1rem', padding: '0.5rem' }}>
                <option value="all">Все теги</option>
                {/* Сюда потом добавим теги */}
              </select>
            </div>
          </div>

          {/* Список объектов */}
          <div style={{ flex: 1, background: 'var(--color-bg-panel)', borderRadius: '12px', border: '1px solid var(--color-border)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
            {(isListExpanded ? fullListData : visibleData).map(item => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ width: 16, height: 16, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                <span style={{ color: 'var(--color-text-main)', flex: 1, fontSize: '1.1rem' }}>{item.name}</span>
                <span style={{ color: 'var(--color-text-muted)', fontSize: '1rem' }}>{item.value}ч</span>
              </div>
            ))}
            
            <button onClick={() => setIsListExpanded(!isListExpanded)} style={{ ...selectStyle, marginTop: '0.5rem', background: 'var(--color-bg-input)', textAlign: 'center', fontSize: '1.1rem', padding: '0.75rem' }}>
              {isListExpanded ? '↑ Свернуть' : '↓ Показать все'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

// Стили (оставил без изменений)
const squareBtnStyle = { width: '65px', height: '65px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--color-border)', borderRadius: '12px', cursor: 'pointer', transition: 'background 0.2s', color: 'var(--color-text-main)', padding: 0 };
const selectStyle = { background: 'var(--color-bg-input)', border: '1px solid var(--color-border)', color: 'var(--color-text-main)', padding: '0.75rem 1rem', borderRadius: '8px', outline: 'none', cursor: 'pointer', width: '100%', height: '65px', fontSize: '1rem' };
const tooltipStyle = { background: 'var(--color-bg-input)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '1rem' };