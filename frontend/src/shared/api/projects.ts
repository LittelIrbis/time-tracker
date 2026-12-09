import { api } from './client';
import type { Project, CreateProjectPayload } from '../../shared/types/api';

export async function getProjects(): Promise<Project[]> {
  const { data } = await api.get<Project[]>('/projects/list');
  return data;
}

export async function createProject(payload: CreateProjectPayload): Promise<Project> {
  const { data } = await api.post<Project>('/projects/create', payload);
  return data;
}
