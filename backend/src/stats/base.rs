use chrono::{DateTime, Utc};
use serde::{Serialize, Deserialize};

use crate::app::operation::OperationResult;


#[derive(Deserialize, Serialize)]
pub enum StatsPeriod {
    DAY,
    WEEK,
    MONTH,
    YEAR,
}

#[derive(Deserialize, Serialize)]
pub enum StatsGroupBy {
    PROJECTS,
    TASKS,
    TAGS,
}

#[derive(Serialize)]
pub struct StatsMeta {
    pub period: StatsPeriod,
    pub group_by: StatsGroupBy,
    pub project_id_filter: Option<i64>,
    pub tag_id_filter: Option<i64>,
}

#[derive(Serialize, sqlx::FromRow)]
pub struct StatsObjectValue {
    pub name: String,
    pub value: f64,
}

#[derive(Serialize, sqlx::FromRow)]
pub struct StatsTotal {
    pub color: String,
    #[serde(flatten)]
    #[sqlx(flatten)]
    pub object_value: StatsObjectValue,
}

#[derive(Serialize)]
pub struct StatsTimeline {
    pub date: DateTime<Utc>,
    pub objects: Vec<StatsObjectValue>,
}

#[derive(sqlx::FromRow)]
pub struct StatsTimelineRow {
    pub date: DateTime<Utc>,
    #[sqlx(flatten)]
    pub object_value: StatsObjectValue,
}

#[derive(Serialize)]
pub struct Stats {
    pub meta: StatsMeta,
    pub total: Vec<StatsTotal>,
    pub timeline: Vec<StatsTimeline>,
}

#[derive(Serialize)]
pub struct StatsResult {
    pub operation_result: OperationResult,
    pub stats: Option<Stats>,
}
