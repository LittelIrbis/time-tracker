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



    // TODO: add implementation
    let object_values = sqlx::query_as::<_, StatsObjectValue>(
        "\
        SELECT name, ROUND(EXTRACT(EPOCH FROM tasks.end - tasks.start) / 3600, 2) AS value \
        FROM tasks \
        WHERE tasks.end <> NULL \
        "
    )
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
            total: vec![
                StatsTotal {
                    color: String::from("#000000"),
                    object_value: StatsObjectValue { name: String::from("plug"), value: 0.0 },
                },
            ],
            timeline: vec![
                StatsTimeline {
                    date: DateTime::parse_from_rfc3339(
                        "2026-10-05T13:18:16.480403+00:00",
                    ).unwrap().into(),
                    objects: object_values,
                },
            ],
        }),
    })
}
