import { api } from './client';
import type { Tag, UpdateTagResult } from '../types/api';

export async function getTags(): Promise<Tag[]> {
  const { data } = await api.get<Tag[]>('/tags/list');
  return data;
}

export async function createTag(payload: { name: string; color: string }): Promise<Tag> {
  const { data } = await api.post<Tag>('/tags/create', payload);
  return data;
}

export async function deleteTag(id: number): Promise<void> {
  await api.post('/tags/delete', { id });
}

export async function updateTag(payload: {
  id: number;
  new_name?: string;
  new_color?: string;
}): Promise<UpdateTagResult> {
  const { data } = await api.post<UpdateTagResult>('/tags/update', payload);
  return data;
}
