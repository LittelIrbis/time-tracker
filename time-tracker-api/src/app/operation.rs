use std::sync::Arc;

use serde::{Serialize, Deserialize};
use axum::response::Json;
use axum::extract::State;

use crate::AppState;


#[derive(Serialize)]
pub enum OperationResultStatus {
    Ok,
    Error,
    NotFound,
    BadRequest,
}

#[derive(Serialize)]
pub struct OperationResult {
    pub status: OperationResultStatus,
}

#[derive(Deserialize)]
pub struct DeleteObject {
    pub id: i64,
}

pub async fn delete_object(
    table_name: &str,
    State(state): State<Arc<AppState>>,
    Json(delete_project): Json<DeleteObject>,
) -> Json<OperationResult> {

    match sqlx::query(format!("DELETE FROM {table_name} WHERE id = $1").as_str())
        .bind(delete_project.id)
        .fetch_one(&state.db_pool)
        .await
    {
        Ok(_) => Json(OperationResult { status: OperationResultStatus::Ok }),
        Err(sqlx::Error::RowNotFound) => Json(OperationResult {
            status: OperationResultStatus::NotFound,
        }),
        Err(_) => Json(OperationResult { status: OperationResultStatus::Error }),
    }
}
