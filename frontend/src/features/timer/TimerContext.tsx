import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTasks, createTask } from '../../shared/api/tasks';
import { getRecords, startRecord, stopRecord } from '../../shared/api/records';
import type { Record as RecordItem } from '../../shared/types/api'; // Используем алиас, чтобы не конфликтовать с встроенным Record

interface TimerContextType {
  isRunning: boolean;
  elapsedSeconds: number;
  activeTaskId: number | null;
  activeRecordId: number | null;
  activeTaskName: string | null;
  startTimer: (name: string, isNew: boolean, projectId?: number | null) => void;
  stopTimer: () => void;
  resetTimer: () => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [activeRecordId, setActiveRecordId] = useState<number | null>(null);
  const [activeTaskName, setActiveTaskName] = useState<string | null>(null);

  // 1. Загружаем данные для поиска активных записей
  const { data: tasks = [] } = useQuery({ queryKey: ['tasks'], queryFn: getTasks });
  const { data: records = [] } = useQuery({ queryKey: ['records'], queryFn: getRecords });

  // 2. При загрузке страницы ищем активную запись (end_time === null)
  useEffect(() => {
    if (records.length === 0 || tasks.length === 0) return;

    const activeRecord = records.find(r => r.end_time === null);

    if (activeRecord) {
      const startTime = new Date(activeRecord.start_time).getTime();
      const now = new Date().getTime();
      const diffSeconds = Math.floor((now - startTime) / 1000);

      if (diffSeconds > 28800) {
        stopRecord(activeRecord.id).then(() => {
          queryClient.invalidateQueries({ queryKey: ['records'] });
        });
        return;
      }

      // Иначе подхватываем её
      const task = tasks.find(t => t.id === activeRecord.task_id);
      if (task) {
        setActiveRecordId(activeRecord.id);
        setActiveTaskId(task.id);
        setActiveTaskName(task.name);
        setElapsedSeconds(diffSeconds);
        setIsRunning(true);
      }
    }
  }, [records, tasks, queryClient]);

  // 3. Тиканье таймера
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds(prev => {
          if (prev >= 28800) {
            stopTimer();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  // 4. Мутации
  const startMutation = useMutation({
    mutationFn: async ({ name, isNew }: { name: string; isNew: boolean }) => {
      let taskId;
      if (isNew) {
        const task = await createTask({ name, start: new Date().toISOString(), end: null });
        taskId = task.id;
      } else {
        const existingTask = tasks.find(t => t.name === name);
        if (!existingTask) throw new Error("Задача не найдена");
        taskId = existingTask.id;
      }
      const record = await startRecord(taskId);
      return { taskId, record, name };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setIsRunning(true);
      setElapsedSeconds(0);
      setActiveRecordId(data.record.id);
      setActiveTaskId(data.taskId);
      setActiveTaskName(data.name);
    }
  });

  const stopMutation = useMutation({
    mutationFn: (recordId: number) => stopRecord(recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      resetTimer();
    }
  });

  // 5. Функции управления
  const startTimer = (name: string, isNew: boolean) => {
    if (isRunning) return;
    startMutation.mutate({ name, isNew });
  };

  const stopTimer = () => {
    if (activeRecordId) {
      stopMutation.mutate(activeRecordId);
    }
  };

  const resetTimer = () => {
    setIsRunning(false);
    setElapsedSeconds(0);
    setActiveRecordId(null);
    setActiveTaskId(null);
    setActiveTaskName(null);
  };

  return (
    <TimerContext.Provider value={{
      isRunning,
      elapsedSeconds,
      activeTaskId,
      activeRecordId,
      activeTaskName,
      startTimer,
      stopTimer,
      resetTimer
    }}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) throw new Error('useTimer must be used within TimerProvider');
  return context;
}