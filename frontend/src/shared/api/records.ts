import { api } from './client';
import type { Record } from '../types/api';

export async function getRecords(): Promise<Record[]> {
  const { data } = await api.get<Record[]>('/records/list');
  return data;
}

export async function startRecord(task_id: number): Promise<Record> {
  const { data } = await api.post<Record>('/records/create', { task_id });
  return data;
}

export async function stopRecord(id: number): Promise<Record> {
  const { data } = await api.post<Record>('/records/stop', { id });
  return data;
}

export async function updateRecord(payload: { 
  id: number; 
  start_time?: string; 
  end_time?: string | null 
}): Promise<Record> {
  const { data } = await api.post<Record>('/records/update', payload);
  return data;
}

export async function deleteRecord(id: number): Promise<void> {
  await api.post('/records/delete', { id });
}
