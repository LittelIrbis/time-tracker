use std::sync::Arc;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use super::base::Record;


#[derive(Deserialize)]
pub struct UpdateRecord {
    pub id: i64,
    pub start_time: Option<DateTime<Utc>>,
    pub end_time: Option<DateTime<Utc>>,
}

#[derive(Serialize)]
pub struct UpdateRecordResult {
    pub operation_result: OperationResult,
    pub record: Option<Record>,
}

pub async fn update_record(
    State(state): State<Arc<AppState>>,
    Json(update_record): Json<UpdateRecord>,
) -> Json<UpdateRecordResult> {

    match sqlx::query_as::<_, Record>(
        "UPDATE records SET \
         start_time = COALESCE($2, start_time), \
         end_time = COALESCE($3, end_time) \
         WHERE id = $1 \
         RETURNING id, task_id, start_time, end_time"
    )
        .bind(update_record.id)
        .bind(update_record.start_time)
        .bind(update_record.end_time)
        .fetch_one(&state.db_pool)
        .await
    {
        Ok(record) => Json(UpdateRecordResult {
            operation_result: OperationResult { status: OperationResultStatus::Ok },
            record: Some(record),
        }),
        Err(sqlx::Error::RowNotFound) => Json(UpdateRecordResult {
            operation_result: OperationResult { status: OperationResultStatus::NotFound },
            record: None,
        }),
        Err(_) => Json(UpdateRecordResult {
            operation_result: OperationResult { status: OperationResultStatus::Error },
            record: None,
        }),
    }
}
