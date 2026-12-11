use std::collections::HashMap;
use std::sync::Arc;

use chrono::{DateTime, Utc};
use axum::extract::Query;
use axum::response::Json;
use axum::extract::State;
use sqlx::PgPool;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use crate::stats::base::{
    Stats,
    StatsPeriod,
    StatsGroupBy,
    StatsTimelineRow,
    StatsTimeline,
    StatsTotal,
    StatsMeta,
    StatsResult,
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
        StatsPeriod::DAY => return Ok(vec![]),
        StatsPeriod::WEEK | StatsPeriod::MONTH => ("day", "1 day"),
        StatsPeriod::YEAR => ("month", "1 month"),
    };

    let (select_name, joins, group_id) = match group_by {
        StatsGroupBy::TASKS => ("tasks.name", "", "tasks.id"),
        StatsGroupBy::PROJECTS => (
            "projects.name",
            "JOIN projects ON projects.id = tasks.project_id",
            "projects.id",
        ),
        StatsGroupBy::TAGS => (
            "tags.name",
            "JOIN task_tags ON task_tags.task_id = tasks.id \
             JOIN tags ON tags.id = task_tags.tag_id",
            "tags.id",
        ),
    };

    let sql = format!("\
        SELECT \
            b.bucket AS date, \
            {select_name} AS name, \
            ROUND(SUM(EXTRACT(EPOCH FROM \
                LEAST(records.end_time, b.bucket + interval '{interval}', $2) \
                - GREATEST(records.start_time, b.bucket, $1) \
            )) / 3600, 1)::float8 AS value \
        FROM generate_series( \
            date_trunc('{trunc}', $1::timestamptz, 'UTC'), \
            $2::timestamptz, \
            interval '{interval}' \
        ) AS b(bucket) \
        JOIN records \
            ON records.start_time < b.bucket + interval '{interval}' \
           AND records.end_time > b.bucket \
        JOIN tasks ON tasks.id = records.task_id \
        {joins} \
        WHERE records.end_time IS NOT NULL \
          AND records.start_time < $2 AND records.end_time > $1 \
          AND ($3::bigint IS NULL OR tasks.project_id = $3) \
          AND ($4::bigint IS NULL OR EXISTS ( \
                SELECT 1 FROM task_tags tt \
                WHERE tt.task_id = tasks.id AND tt.tag_id = $4)) \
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
        match timeline.last_mut() {
            Some(last) if last.date == row.date => last.objects.push(row.object_value),
            _ => timeline.push(StatsTimeline {
                date: row.date,
                objects: vec![row.object_value],
            }),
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

    let project_id_filter = match params.get("project_id_filter") {
        Some(project_id_filter) => match project_id_filter.parse::<i64>() {
            Ok(project_id_filter) => Some(project_id_filter),
            Err(_) => return GET_STATS_400_RESULT,
        },
        None => None,
    };
    let tag_id_filter = match params.get("tag_id_filter") {
        Some(tag_id_filter) => match tag_id_filter.parse::<i64>() {
            Ok(tag_id_filter) => Some(tag_id_filter),
            Err(_) => return GET_STATS_400_RESULT,
        },
        None => None,
    };

    let get_value_from_records = "\
        ROUND(SUM(EXTRACT(EPOCH FROM \
            LEAST(records.end_time, $2) - GREATEST(records.start_time, $1) \
        )) / 3600, 1)::float8 AS value";

    let period_filter_sql = " \
        AND records.start_time < $2 AND records.end_time > $1 \
        AND ($3::bigint IS NULL OR tasks.project_id = $3) \
        AND ($4::bigint IS NULL OR EXISTS ( \
            SELECT 1 FROM task_tags tt \
            WHERE tt.task_id = tasks.id AND tt.tag_id = $4))";

    let now = Utc::now();

    let (period_start_time, period_end_time) = match period {
        StatsPeriod::DAY => {
            let end_time = now;
            let start_time = end_time - chrono::Duration::days(1);

            (start_time, end_time)
        },
        StatsPeriod::WEEK => {
            let end_time = now;
            let start_time = end_time - chrono::Duration::weeks(1);

            (start_time, end_time)
        },
        StatsPeriod::MONTH => {
            let end_time = now;
            let start_time = end_time - chrono::Duration::days(30);

            (start_time, end_time)
        },
        StatsPeriod::YEAR => {
            let end_time = now;
            let start_time = end_time - chrono::Duration::days(365);

            (start_time, end_time)
        },
    };

    let records_join = format!(" \
        LEFT JOIN records ON records.task_id = tasks.id \
        WHERE records.end_time IS NOT NULL{period_filter_sql}");

    let total_object_values = sqlx::query_as::<_, StatsTotal>(match group_by {
        StatsGroupBy::TASKS => format!("\
            SELECT tasks.name, '#0000ff' AS color, {get_value_from_records} \
            FROM tasks \
            {records_join} \
            GROUP BY tasks.id"),
        StatsGroupBy::PROJECTS => format!("\
            SELECT projects.name, projects.color, {get_value_from_records} \
            FROM projects \
            LEFT JOIN tasks ON tasks.project_id = projects.id \
            {records_join} \
            GROUP BY projects.id"),
        StatsGroupBy::TAGS => format!("\
            SELECT tags.name, tags.color, {get_value_from_records} \
            FROM tags \
            LEFT JOIN task_tags ON task_tags.tag_id = tags.id
            LEFT JOIN tasks ON tasks.id = task_tags.task_id
            {records_join} \
            GROUP BY tags.id"),
    }.as_str())
        .bind(period_start_time)
        .bind(period_end_time)
        .bind(project_id_filter)
        .bind(tag_id_filter)
        .fetch_all(&state.db_pool)
        .await
        .unwrap();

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
