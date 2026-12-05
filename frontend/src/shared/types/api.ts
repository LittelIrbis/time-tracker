// Task =========================================
export interface Task {
  id: number;
  name: string;
  start: string;
  end: string | null;
}

export interface CreateTaskPayload {
  name: string;
  start: string;
  end: string | null;
  project_id?: number | null;
  planned_until?: string | null;
}

export interface UpdateTaskResult {
  operation_result: {
    status: 'Ok' | 'Error' | 'NotFound';
  };
  task: Task | null;
}

export interface Task {
  id: number;
  name: string;
  start: string;
  end: string | null;
  project_id: number | null;
  planned_until: string | null;
  is_completed: boolean;
}

// Project ======================================
export interface Project {
  id: number;
  name: string;
  color: string;
  created_at: string;
  default_deadline: string | null;
  description: string | null;
}
export interface CreateProjectPayload {
  name: string;
  description?: string | null;
  color?: string | null;
  default_deadline?: string | null;
}
export interface Project {
  id: number;
  name: string;
  description: string | null;
  color: string;
  default_deadline: string | null;
  created_at: string;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface Record {
  id: number;
  task_id: number;
  start_time: string;
  end_time: string | null;
}