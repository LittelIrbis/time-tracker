import { useState } from 'react';
import { Layout } from '../app/Layout';
import { 
  PieChart, Pie, Cell, 
  BarChart, Bar, XAxis, YAxis, Tooltip, 
  LineChart, Line, 
  ResponsiveContainer 
} from 'recharts';

// --- ЦВЕТА И ПРОЕКТЫ ---
const COLORS = ['#7c4dff', '#26a69a', '#ff4081', '#ffb300', '#8d6e63', '#888888'];
const PROJECTS = ['Проект 1', 'Проект 2', 'Проект 3', 'Проект 4', 'Проект 5', 'Прочее'];

// --- МОКОВЫЕ ДАННЫЕ ---
const PIE_DATA = PROJECTS.map((name, i) => ({ name, value: Math.floor(Math.random() * 20) + 5, color: COLORS[i] }));

const TIMELINE_DATA = [
  { label: 'Пн', 'Проект 1': 2, 'Проект 2': 4, 'Проект 3': 1 },
  { label: 'Вт', 'Проект 1': 3, 'Проект 2': 2, 'Проект 3': 0 },
  { label: 'Ср', 'Проект 1': 1, 'Проект 2': 5, 'Проект 3': 2 },
  { label: 'Чт', 'Проект 1': 4, 'Проект 2': 1, 'Проект 3': 3 },
  { label: 'Пт', 'Проект 1': 2, 'Проект 2': 3, 'Проект 3': 1 },
  { label: 'Сб', 'Проект 1': 0, 'Проект 2': 1, 'Проект 3': 2 },
  { label: 'Вс', 'Проект 1': 1, 'Проект 2': 0, 'Проект 3': 1 },
];

export function StatisticsPage() {
  const [chartType, setChartType] = useState<'pie' | 'bar' | 'line'>('pie');
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const [displayBy, setDisplayBy] = useState<'projects' | 'tasks' | 'tags'>('projects');
  const [isListExpanded, setIsListExpanded] = useState(false);
  
  // Фильтры для правой части
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedTag, setSelectedTag] = useState('all');

  const visibleData = PIE_DATA.slice(0, 6);
  const fullListData = PIE_DATA;

  return (
    <Layout title="Статистика">
      <div style={{ display: 'flex', gap: '2rem', height: 'calc(100vh - 150px)' }}>
        
        {/* ЛЕВАЯ ЧАСТЬ (Графики) */}
        <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Панель управления */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'var(--color-bg-panel)', padding: '1rem 1.5rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
            
            {/* Кнопки типа диаграммы (увеличенные) */}
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                onClick={() => setChartType('pie')} 
                style={{ ...squareBtnStyle, background: chartType === 'pie' ? 'var(--color-accent-muted)' : 'transparent' }}
              >
                <div style={{ width: 24, height: 24, borderRadius: '50%', border: '3px solid var(--color-text-main)' }} />
              </button>
              <button 
                onClick={() => setChartType('bar')} 
                style={{ ...squareBtnStyle, background: chartType === 'bar' ? 'var(--color-accent-muted)' : 'transparent' }}
              >
                 <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 24 }}>
                  <div style={{ width: 5, height: 12, background: 'var(--color-text-main)' }} />
                  <div style={{ width: 5, height: 20, background: 'var(--color-text-main)' }} />
                  <div style={{ width: 5, height: 15, background: 'var(--color-text-main)' }} />
                </div>
              </button>
              <button 
                onClick={() => setChartType('line')} 
                style={{ ...squareBtnStyle, background: chartType === 'line' ? 'var(--color-accent-muted)' : 'transparent' }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-main)" strokeWidth="3"><polyline points="3 17 9 11 13 15 21 7" /></svg>
              </button>
            </div>

            {/* Выбор периода в одной строке */}
            <select value={period} onChange={e => setPeriod(e.target.value as any)} style={{ ...selectStyle, width: 'auto', minWidth: '150px' }}>
              <option value="day">День</option>
              <option value="week">Неделя</option>
              <option value="month">Месяц</option>
            </select>
          </div>

          {/* ГРАФИК */}
          <div style={{ flex: 1, background: 'var(--color-bg-panel)', borderRadius: '12px', border: '1px solid var(--color-border)', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'pie' ? (
                <PieChart>
                  <Pie 
                    data={visibleData} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius="100%" 
                    stroke='#f9f9f9'
                    strokeWidth={2} 
                  >
                    {visibleData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              ) : chartType === 'bar' ? (
                <BarChart data={TIMELINE_DATA} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="white" tick={{ fontSize: 14, fill: 'var(--color-text-muted)' }} axisLine={true} tickLine={false} />
                  <YAxis stroke="var(--color-text-muted)" tick={{ fontSize: 14 }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                  {PROJECTS.slice(0, 3).map((proj, i) => (
                    <Bar key={proj} dataKey={proj} stackId="a" fill={COLORS[i]} radius={i === 2 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                  ))}
                </BarChart>
              ) : (
                <LineChart data={TIMELINE_DATA} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <YAxis stroke="var(--color-text-muted)" tick={{ fontSize: 14 }} />
                  <XAxis dataKey="label" stroke="white" tick={{ fontSize: 14, fill: 'var(--color-text-muted)' }} axisLine={true} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  {PROJECTS.slice(0, 3).map((proj, i) => (
                    <Line key={proj} type="monotone" dataKey={proj} stroke={COLORS[i]} strokeWidth={3} dot={{ r: 4 }} />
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
            <select value={displayBy} onChange={e => setDisplayBy(e.target.value as any)} style={{ ...selectStyle, fontSize: '1.1rem', padding: '0.75rem 1rem' }}>
              <option value="projects">Проекты</option>
              <option value="tasks">Задачи</option>
              <option value="tags">Теги</option>
            </select>
            
            {/* Выпадающие списки выбора проекта и тега */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)} style={{ ...selectStyle, flex: 1, fontSize: '1rem', padding: '0.5rem' }}>
                <option value="all">Все проекты</option>
                <option value="1">Проект 1</option>
                <option value="2">Проект 2</option>
              </select>
              <select value={selectedTag} onChange={e => setSelectedTag(e.target.value)} style={{ ...selectStyle, flex: 1, fontSize: '1rem', padding: '0.5rem' }}>
                <option value="all">Все теги</option>
                <option value="1">Важное</option>
                <option value="2">Срочно</option>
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

// Стили
const squareBtnStyle = { 
  width: '65px',
  height: '65px', 
  display: 'flex', 
  alignItems: 'center', 
  justifyContent: 'center', 
  border: '2px solid var(--color-border)', 
  borderRadius: '12px', 
  cursor: 'pointer', 
  transition: 'background 0.2s', 
  color: 'var(--color-text-main)', 
  padding: 0 
};

const selectStyle = { 
  background: 'var(--color-bg-input)', 
  border: '1px solid var(--color-border)', 
  color: 'var(--color-text-main)', 
  padding: '0.75rem 1rem', 
  borderRadius: '8px', 
  outline: 'none', 
  cursor: 'pointer', 
  width: '100%', 
  height: '65px', 
  fontSize: '1rem' 
};

const tooltipStyle = { 
  background: 'var(--color-bg-input)', 
  border: 'none', 
  borderRadius: '8px', 
  color: '#fff', 
  fontSize: '1rem' 
};