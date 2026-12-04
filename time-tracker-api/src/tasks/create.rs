use std::sync::Arc;

use chrono::{DateTime, Utc};
use serde::Deserialize;
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use super::base::Task;


#[derive(Deserialize)]
pub struct CreateTask {
    pub name: String,
    pub start: DateTime<Utc>,
    pub end: Option<DateTime<Utc>>,
    pub project_id: Option<i64>,
    pub planned_until: Option<DateTime<Utc>>,
}

pub async fn create_task(
    State(state): State<Arc<AppState>>,
    Json(create_task): Json<CreateTask>,
) -> Json<Task> {

    let new_task: Task = 
        sqlx::query_as(
            "INSERT INTO tasks (name, start, \"end\", project_id, planned_until) \
             VALUES ($1, $2, $3, $4, $5) \
             RETURNING id, name, start, \"end\", project_id, planned_until, is_completed"
        )
        .bind(create_task.name)
        .bind(create_task.start)
        .bind(create_task.end)
        .bind(create_task.project_id)
        .bind(create_task.planned_until)
        .fetch_one(&state.db_pool)
        .await
        .unwrap();

    Json(new_task)
}
