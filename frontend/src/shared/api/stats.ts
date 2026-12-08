import { api } from './client';
import type { StatsResult, StatsPeriod, StatsGroupBy } from '../types/api';

export async function getStats(
  period: StatsPeriod,
  group_by: StatsGroupBy,
  project_id_filter?: number | null,
  tag_id_filter?: number | null
): Promise<StatsResult> {
  
  // query параметры
  const params = new URLSearchParams({
    period,
    group_by,
  });

  if (project_id_filter) params.append('project_id_filter', project_id_filter.toString());
  if (tag_id_filter) params.append('tag_id_filter', tag_id_filter.toString());

  const { data } = await api.get<StatsResult>(`/stats/get?${params.toString()}`);
  return data;
}