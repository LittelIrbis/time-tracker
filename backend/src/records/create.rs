use std::sync::Arc;

use serde::Deserialize;
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use super::base::Record;


#[derive(Deserialize)]
pub struct CreateRecord {
    pub task_id: i64,
}

pub async fn create_record(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CreateRecord>,
) -> Json<Record> {

    let record: Record = sqlx::query_as(
        "INSERT INTO records (task_id) VALUES ($1) RETURNING id, task_id, start_time, end_time"
    )
        .bind(payload.task_id)
        .fetch_one(&state.db_pool)
        .await
        .unwrap();

    Json(record)
}
