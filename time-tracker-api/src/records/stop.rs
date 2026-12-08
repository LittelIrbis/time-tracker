use std::sync::Arc;

use serde::Deserialize;
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use super::base::Record;


#[derive(Deserialize)]
pub struct StopRecord {
    pub id: i64,
}

pub async fn stop_record(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<StopRecord>,
) -> Json<Record> {
    let record: Record = sqlx::query_as(
        "UPDATE records SET end_time = NOW() WHERE id = $1 \
        RETURNING id, task_id, start_time, end_time"
    )
        .bind(payload.id)
        .fetch_one(&state.db_pool)
        .await
        .unwrap();

    Json(record)
}
