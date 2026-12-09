import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getRecords } from '../shared/api/records';
import { getTasks } from '../shared/api/tasks';
import { getProjects } from '../shared/api/projects';
import { RecordDetailsModal } from '../features/records/RecordDetailsModal';
import type { Record } from '../shared/types/api';
import { CreateRecordModal } from '../features/records/CreateRecordModal';
import { EditRecordModal } from '../features/records/EditRecordModal';
import type { Record as RecordItem } from '../shared/types/api';

import { Layout } from '../app/Layout';
import { format, isToday, isTomorrow, isThisWeek, isThisMonth } from 'date-fns';
import { ru } from 'date-fns/locale';


export function RecordsPage() {
  // Состояния фильтров
  const [sortAsc, setSortAsc] = useState(false); // По умолчанию новые сверху
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'month'>('all');
  const [projectFilter, setProjectFilter] = useState<number | 'all'>('all');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<Record | null>(null);

  // Загружаем данные
  const { data: records = [], isLoading: isLoadingRecords } = useQuery({ queryKey: ['records'], queryFn: getRecords });
  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({ queryKey: ['projects'], queryFn: getProjects });

  // Логика фильтрации и сортировки
  const filteredAndSortedRecords = useMemo(() => {
    let result = [...records];

    // 1. Фильтр по проекту (через задачу)
    if (projectFilter !== 'all') {
      result = result.filter(record => {
        const task = tasks.find(t => t.id === record.task_id);
        return task?.project_id === projectFilter;
      });
    }

    // 2. Фильтр по дате
    if (dateRange !== 'all') {
      result = result.filter(record => {
        const date = new Date(record.start_time);
        if (dateRange === 'today') return isToday(date);
        if (dateRange === 'tomorrow') return isTomorrow(date);
        if (dateRange === 'week') return isThisWeek(date);
        if (dateRange === 'month') return isThisMonth(date);
        return true;
      });
    }

    // 3. Сортировка по времени начала
    return result.sort((a, b) => {
      const timeA = new Date(a.start_time).getTime();
      const timeB = new Date(b.start_time).getTime();
      return sortAsc ? timeA - timeB : timeB - timeA;
    });
  }, [records, tasks, projectFilter, dateRange, sortAsc]);

  // Вспомогательная функция для получения информации о задаче (имя + цвет)
  const getTaskInfo = (taskId: number) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return { name: 'Неизвестная задача', color: '#888' };
    
    const project = projects.find(p => p.id === task.project_id);
    return {
      name: task.name,
      color: project?.color || '#888'
    };
  };

  // Вспомогательная функция для форматирования длительности (Ч:ММ:СС)
  const formatDuration = (start: string, end: string | null) => {
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date();
    const diff = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (isLoadingRecords || isLoadingTasks || isLoadingProjects) {
    return <Layout title="Записи"><p style={{ color: 'var(--color-text-main)' }}>Загрузка...</p></Layout>;
  }

  return (
    <Layout title="Записи">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        
        {/* ПАНЕЛЬ ФИЛЬТРОВ (как на странице задач) */}
        <div style={{ 
          display: 'flex', 
          gap: '1rem',
          flexWrap: 'wrap', 
          alignItems: 'center', 
          background: 'var(--color-bg-panel)', 
          padding: '1rem 1.5rem',
          borderRadius: '12px',
          border: '1px solid var(--color-border)'
        }}>
          {/* Кнопка направления сортировки */}
          <button onClick={() => setSortAsc(!sortAsc)} style={btnStyle}>
            {sortAsc ? '↑' : '↓'}
          </button>

          {/* Фильтр по дате */}
          <select value={dateRange} onChange={e => setDateRange(e.target.value as any)} style={selectStyle}>
            <option value="all">Все время</option>
            <option value="today">Сегодня</option>
            <option value="tomorrow">Завтра</option>
            <option value="week">Неделя</option>
            <option value="month">Месяц</option>
          </select>

          {/* Фильтр по проекту */}
          <select value={projectFilter} onChange={e => setProjectFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))} style={selectStyle}>
            <option value="all">Все проекты</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        {/* Карточка "Новая запись" */}
        <div 
          onClick={() => setIsCreateOpen(true)}
          style={{
            background: 'transparent',
            border: '2px dashed var(--color-accent-muted)',
            borderRadius: '8px',
            padding: '2rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            transition: 'background 0.2s',
            marginBottom: '0.5rem'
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
          <span style={{ color: 'var(--color-text-main)', fontSize: '1.1rem' }}>Новая запись</span>
        </div>

        {/* СПИСОК ЗАПИСЕЙ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          
          {filteredAndSortedRecords.length === 0 && (
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', marginTop: '1rem' }}>Записей не найдено</p>
          )}

          {filteredAndSortedRecords.map(record => {
            const taskInfo = getTaskInfo(record.task_id);

            return (
              <div key={record.id}
                onClick={() => setSelectedRecord(record)}
                style={{
                  background: 'var(--color-bg-panel)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  padding: '0', 
                  display: 'flex',
                  alignItems: 'stretch',
                  overflow: 'hidden',
                  minHeight: '80px',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-bg-panel)'}
              >
                
                {/* цвет проекта (полоска слева) */}
                <div style={{ 
                  width: '10px', 
                  background: taskInfo.color, 
                  flexShrink: 0
                }} />

                {/* ОСТАЛЬНОЙ КОНТЕНТ */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '1rem', 
                  padding: '1rem',
                  flex: 1,
                  boxSizing: 'border-box'
                }}>
                  
                  {/* Время начала */}
                  <div style={{ 
                    color: 'var(--color-text-muted)', 
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    minWidth: '50px' // Чтобы времена были выровнены
                  }}>
                    {format(new Date(record.start_time), 'HH:mm', { locale: ru })}
                  </div>

                  {/* Название задачи */}
                  <div style={{ flex: 1, color: 'var(--color-text-main)' }}>
                    {taskInfo.name}
                    {/* Если запись активна, добавляем пульсирующую точку */}
                    {!record.end_time && (
                      <span style={{
                        display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                        background: 'var(--color-danger)', marginLeft: '0.5rem', animation: 'pulse 1.5s infinite'
                      }} title="Идёт сейчас" />
                    )}
                  </div>

                  {/* Длительность */}
                  <div style={{ 
                    fontWeight: 600, 
                    fontSize: '0.95rem', 
                    color: record.end_time ? 'var(--color-text-main)' : 'var(--color-accent)', 
                    minWidth: '80px', 
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums'
                  }}>
                    {formatDuration(record.start_time, record.end_time)}
                  </div>
                </div>
              </div>
            );
          })}

        </div>

      </div>

      <RecordDetailsModal
        record={selectedRecord}
        task={selectedRecord ? tasks.find(t => t.id === selectedRecord.task_id) : undefined}
        project={
            selectedRecord 
            ? projects.find(p => p.id === tasks.find(t => t.id === selectedRecord.task_id)?.project_id) 
            : undefined
        }
        onClose={() => setSelectedRecord(null)}
      />

      <CreateRecordModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <EditRecordModal record={editingRecord} onClose={() => setEditingRecord(null)} />

    </Layout>
  );
}

// Стили (взяты со страницы задач)
const btnStyle = {
  background: 'var(--color-bg-input)', border: '1px solid var(--color-border)', 
  color: 'var(--color-text-main)', padding: '0.6rem 1.2rem',
  borderRadius: '8px', cursor: 'pointer', fontSize: '0.95rem'
};

const selectStyle = {
  background: 'var(--color-bg-input)',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text-main)',
  padding: '0.6rem 1.2rem',
  borderRadius: '8px',
  outline: 'none',
  cursor: 'pointer',
  fontSize: '0.95rem'
};