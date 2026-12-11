use std::collections::HashMap;
use std::sync::Arc;

use chrono::{DateTime, Utc, Duration};
use axum::extract::Query;
use axum::response::Json;
use axum::extract::State;
use sqlx::PgPool;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use crate::stats::base::{
    Stats, StatsPeriod, StatsGroupBy, StatsTimelineRow, StatsTimeline, StatsTotal, StatsMeta, StatsResult,
};

const GET_STATS_400_RESULT: Json<StatsResult> = Json(StatsResult {
    operation_result: OperationResult { status: OperationResultStatus::BadRequest },
    stats: None,
});

async fn get_timeline_stats(
    pool: &PgPool,
    period: &StatsPeriod,
    group_by: &StatsGroupBy,
    period_start: DateTime<Utc>,
    period_end: DateTime<Utc>,
    project_id_filter: Option<i64>,
    tag_id_filter: Option<i64>,
) -> Result<Vec<StatsTimeline>, sqlx::Error> {

    let (trunc, interval) = match period {
        StatsPeriod::DAY => ("hour", "1 hour"), 
        StatsPeriod::WEEK | StatsPeriod::MONTH => ("day", "1 day"),
        StatsPeriod::YEAR => ("month", "1 month"),
    };

    // Настраиваем JOIN в зависимости от группировки
    let (select_name, joins, group_id) = match group_by {
        StatsGroupBy::TASKS => (
            "tasks.name",
            "LEFT JOIN tasks ON tasks.id = records.task_id",
            "tasks.id"
        ),
        StatsGroupBy::PROJECTS => (
            "projects.name",
            "LEFT JOIN tasks ON tasks.id = records.task_id LEFT JOIN projects ON projects.id = tasks.project_id",
            "projects.id"
        ),
        StatsGroupBy::TAGS => (
            "tags.name",
            "LEFT JOIN tasks ON tasks.id = records.task_id LEFT JOIN task_tags ON task_tags.task_id = tasks.id LEFT JOIN tags ON tags.id = task_tags.tag_id",
            "tags.id"
        ),
    };

    let sql = format!("\
        SELECT \
            b.bucket AS date, \
            {select_name} AS name, \
            COALESCE(ROUND(SUM(EXTRACT(EPOCH FROM (records.end_time - records.start_time))) / 3600, 2)::float8, 0.0) AS value \
        FROM generate_series( \
            date_trunc('{trunc}', $1::timestamptz, 'UTC'), \
            $2::timestamptz, \
            interval '{interval}' \
        ) AS b(bucket) \
        LEFT JOIN records \
            ON records.start_time < b.bucket + interval '{interval}' \
           AND records.end_time > b.bucket \
           AND records.end_time IS NOT NULL \
        {joins} \
        WHERE ($3::bigint IS NULL OR tasks.project_id = $3) \
          AND ($4::bigint IS NULL OR EXISTS ( \
                SELECT 1 FROM task_tags tt \
                WHERE tt.task_id = records.task_id AND tt.tag_id = $4)) \
        GROUP BY b.bucket, {group_id}, {select_name} \
        ORDER BY b.bucket, {select_name}");

    let rows = sqlx::query_as::<_, StatsTimelineRow>(&sql)
        .bind(period_start)
        .bind(period_end)
        .bind(project_id_filter)
        .bind(tag_id_filter)
        .fetch_all(pool)
        .await?;

    let mut timeline: Vec<StatsTimeline> = Vec::new();

    for row in rows {
        // Собираем значение только если оно не пустое
        let object_value = match (row.name, row.value) {
            (Some(name), Some(value)) => Some(crate::stats::base::StatsObjectValue { name, value }),
            _ => None,
        };

        match timeline.last_mut() {
            // Если дата уже есть в массиве, добавляем в неё проект
            Some(last) if last.date == row.date => {
                if let Some(val) = object_value {
                    last.objects.push(val);
                }
            },
            _ => {
                timeline.push(StatsTimeline {
                    date: row.date,
                    objects: object_value.map(|val| vec![val]).unwrap_or_default(),
                });
            },
        }
    }

    Ok(timeline)
}

pub async fn get_stats(
    State(state): State<Arc<AppState>>,
    Query(params): Query<HashMap<String, String>>,
) -> Json<StatsResult> {

    let period = match params.get("period") {
        Some(period) => match period.as_str() {
            "DAY" => StatsPeriod::DAY,
            "WEEK" => StatsPeriod::WEEK,
            "MONTH" => StatsPeriod::MONTH,
            "YEAR" => StatsPeriod::YEAR,
            _ => return GET_STATS_400_RESULT,
        },
        None => return GET_STATS_400_RESULT,
    };
    let group_by = match params.get("group_by") {
        Some(group_by) => match group_by.as_str() {
            "PROJECTS" => StatsGroupBy::PROJECTS,
            "TASKS" => StatsGroupBy::TASKS,
            "TAGS" => StatsGroupBy::TAGS,
            _ => return GET_STATS_400_RESULT,
        },
        None => return GET_STATS_400_RESULT,
    };

    let project_id_filter = params.get("project_id_filter").and_then(|s| s.parse::<i64>().ok());
    let tag_id_filter = params.get("tag_id_filter").and_then(|s| s.parse::<i64>().ok());

    let now = Utc::now();
    let (period_start_time, period_end_time) = match period {
        StatsPeriod::DAY => (now - Duration::days(1), now),
        StatsPeriod::WEEK => (now - Duration::weeks(1), now),
        StatsPeriod::MONTH => (now - Duration::days(30), now),
        StatsPeriod::YEAR => (now - Duration::days(365), now),
    };

    // --- ЗАПРОС ДЛЯ TOTAL (Общая сумма за период) ---
    let total_object_values = match group_by {
        StatsGroupBy::TASKS => {
            sqlx::query_as::<_, StatsTotal>(
                "SELECT tasks.name, COALESCE(projects.color, '#7c4dff') as color, \
                 COALESCE(ROUND(SUM(EXTRACT(EPOCH FROM (records.end_time - records.start_time))) / 3600, 2)::float8, 0.0) AS value \
                 FROM tasks \
                 LEFT JOIN projects ON tasks.project_id = projects.id \
                 LEFT JOIN records ON records.task_id = tasks.id \
                    AND records.end_time IS NOT NULL \
                    AND records.start_time < $2 AND records.end_time > $1 \
                 WHERE ($3::bigint IS NULL OR tasks.project_id = $3) \
                 GROUP BY tasks.id, tasks.name, projects.color"
            ).bind(period_start_time).bind(period_end_time).bind(project_id_filter).fetch_all(&state.db_pool).await.unwrap()
        },
        StatsGroupBy::PROJECTS => {
            sqlx::query_as::<_, StatsTotal>(
                "SELECT projects.name, projects.color, \
                 COALESCE(ROUND(SUM(EXTRACT(EPOCH FROM (records.end_time - records.start_time))) / 3600, 2)::float8, 0.0) AS value \
                 FROM projects \
                 LEFT JOIN tasks ON tasks.project_id = projects.id \
                 LEFT JOIN records ON records.task_id = tasks.id \
                    AND records.end_time IS NOT NULL \
                    AND records.start_time < $2 AND records.end_time > $1 \
                 GROUP BY projects.id, projects.name, projects.color"
            ).bind(period_start_time).bind(period_end_time).fetch_all(&state.db_pool).await.unwrap()
        },
        StatsGroupBy::TAGS => {
            sqlx::query_as::<_, StatsTotal>(
                "SELECT tags.name, tags.color, \
                 COALESCE(ROUND(SUM(EXTRACT(EPOCH FROM (records.end_time - records.start_time))) / 3600, 2)::float8, 0.0) AS value \
                 FROM tags \
                 LEFT JOIN task_tags ON task_tags.tag_id = tags.id \
                 LEFT JOIN tasks ON tasks.id = task_tags.task_id \
                 LEFT JOIN records ON records.task_id = tasks.id \
                    AND records.end_time IS NOT NULL \
                    AND records.start_time < $2 AND records.end_time > $1 \
                 GROUP BY tags.id, tags.name, tags.color"
            ).bind(period_start_time).bind(period_end_time).fetch_all(&state.db_pool).await.unwrap()
        },
    };

    let timeline_stats = get_timeline_stats(
            &state.db_pool,
            &period,
            &group_by,
            period_start_time,
            period_end_time,
            project_id_filter,
            tag_id_filter,
        )
        .await
        .unwrap();

    Json(StatsResult {
        operation_result: OperationResult { status: OperationResultStatus::Ok },
        stats: Some(Stats {
            meta: StatsMeta {
                period,
                group_by,
                project_id_filter,
                tag_id_filter,
            },
            total: total_object_values,
            timeline: timeline_stats,
        }),
    })
}
