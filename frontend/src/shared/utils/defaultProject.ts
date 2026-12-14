import { api } from '../api/client';
import type { Project } from '../types/api';

const DEFAULT_PROJECT_NAME = 'Без проекта';

export async function getOrCreateDefaultProject(): Promise<Project> {

  const { data: projects } = await api.get<Project[]>('/projects/list');
  const existingDefault = projects.find(p => p.name === DEFAULT_PROJECT_NAME);
  
  if (existingDefault) {
    return existingDefault;
  }

  const { data: newProject } = await api.post<Project>('/projects/create', {
    name: DEFAULT_PROJECT_NAME,
    color: '#888888',
    description: 'Задачи без явно указанного проекта'
  });

  return newProject;
}
