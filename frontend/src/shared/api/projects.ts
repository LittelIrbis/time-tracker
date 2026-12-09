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

export async function updateProject(payload: {
  id: number;
  new_name?: string;
  new_description?: string | null;
  new_color?: string;
  new_default_deadline?: string | null;
}): Promise<UpdateProjectResult> {
  const { data } = await api.post<UpdateProjectResult>('/projects/update', payload);
  return data;
}

export async function deleteProject(id: number): Promise<void> {
  await api.post('/projects/delete', { id });
}

export async function getProjectStats(id: number): Promise<{ total_tasks: number; completed_tasks: number }> {
  const { data } = await api.get(`/projects/${id}/stats`);
  return data;
}
export interface UpdateProjectResult {
  operation_result: { status: 'Ok' | 'Error' | 'NotFound' };
  project: Project | null;
}
