use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use super::base::Record;


pub async fn list_records(State(state): State<Arc<AppState>>) -> Json<Vec<Record>> {
    let records = sqlx::query_as::<_, Record>(
        "SELECT id, task_id, start_time, end_time FROM records ORDER BY start_time DESC"
    )
        .fetch_all(&state.db_pool)
        .await
        .unwrap();

    Json(records)
}
