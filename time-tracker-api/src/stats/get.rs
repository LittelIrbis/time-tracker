use std::collections::HashMap;
use std::sync::Arc;

use chrono::{DateTime, Utc};
use axum::extract::Query;
use axum::response::Json;
use axum::extract::State;
use sqlx::PgConnection;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use crate::stats::base::{
    Stats,
    StatsPeriod,
    StatsGroupBy,
    StatsTimeline,
    StatsTotal,
    StatsObjectValue,
    StatsMeta,
    StatsResult,
};


const GET_STATS_400_RESULT: Json<StatsResult> = Json(StatsResult {
    operation_result: OperationResult { status: OperationResultStatus::BadRequest },
    stats: None,
});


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
        ROUND(SUM(EXTRACT( \
            EPOCH FROM records.end_time - records.start_time)) / 3600, 1 \
        )::float8 AS value";

    let period_filter_sql = " AND records.start_time < $2 AND records.end_time > $1";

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
        .fetch_all(&state.db_pool)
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
            timeline: vec![
                // TODO: add implementation
                StatsTimeline {
                    date: DateTime::parse_from_rfc3339(
                        "2026-10-05T13:18:16.480403+00:00",
                    ).unwrap().into(),
                    objects: vec![],
                },
            ],
        }),
    })
}
