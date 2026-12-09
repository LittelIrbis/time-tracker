// Task =========================================
// export interface Task {
//   id: number;
//   name: string;
//   start: string;
//   end: string | null;
// }

export interface Task {
  id: number;
  name: string;
  start: string;
  end: string | null;
  project_id: number | null;
  planned_until: string | null;
  is_completed: boolean;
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
// export interface Project {
//   id: number;
//   name: string;
//   description: string | null;
//   color: string;
//   default_deadline: string | null;
//   created_at: string;
// }


// Tag =========================================
export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface UpdateTagResult {
  operation_result: { status: 'Ok' | 'Error' | 'NotFound' };
  tag: Tag | null;
}


// Record =========================================
export interface Record {
  id: number;
  task_id: number;
  start_time: string;
  end_time: string | null;
}


// Statistic =========================================
export type StatsPeriod = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';
export type StatsGroupBy = 'PROJECTS' | 'TASKS' | 'TAGS';

export interface StatsObjectValue {
  name: string;
  value: number;
}

export interface StatsTotal extends StatsObjectValue {
  color: string;
}

export interface StatsTimeline {
  date: string;
  objects: StatsObjectValue[];
}

export interface Stats {
  meta: {
    period: StatsPeriod;
    group_by: StatsGroupBy;
    project_id_filter: number | null;
    tag_id_filter: number | null;
  };
  total: StatsTotal[];
  timeline: StatsTimeline[];
}

export interface StatsResult {
  operation_result: { status: 'Ok' | 'Error' | 'NotFound' | 'BadRequest' };
  stats: Stats | null;
}
