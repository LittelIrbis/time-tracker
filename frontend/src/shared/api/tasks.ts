import { api } from './client';
import type { 
  Task, 
  CreateTaskPayload, 
  UpdateTaskResult 
} from '../../shared/types/api';

export async function getTasks(): Promise<Task[]> {
  const { data } = await api.get<Task[]>('/tasks/list');
  return data;
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  const { data } = await api.post<Task>('/tasks/create', payload);
  return data;
}

// Остановить таймер
// export async function stopTask(id: number): Promise<UpdateTaskResult> {
//   const { data } = await api.post<UpdateTaskResult>('/tasks/update', {
//     id,
//     new_end: new Date().toISOString(),
//   });
//   return data;
// }

export async function deleteTask(id: number): Promise<void> {
  await api.post('/tasks/delete', { id });
}

// export async function updateTask(payload: {
//   id: number;
//   new_name?: string | null;
//   new_start?: string | null;
//   new_end?: string | null;
//   new_project_id?: number | null;
//   new_planned_until?: string | null;
//   new_is_completed?: boolean;
// }): Promise<UpdateTaskResult> {
//   const { data } = await api.post<UpdateTaskResult>('/tasks/update', payload);
//   return data;
// }

export async function updateTask(payload: {
  id: number;
  new_name?: string;
  new_project_id?: number | null;
  new_planned_until?: string | null;
  new_is_completed?: boolean;
}): Promise<UpdateTaskResult> {
  const { data } = await api.post<UpdateTaskResult>('/tasks/update', payload);
  return data;
}