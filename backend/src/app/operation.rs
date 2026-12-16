use std::sync::Arc;

use serde::{Serialize, Deserialize};
use axum::response::Json;
use axum::extract::State;

use crate::AppState;


#[derive(Serialize, Debug, PartialEq)]
pub enum OperationResultStatus {
    Ok,
    Error,
    NotFound,
    BadRequest,
}

#[derive(Serialize, Debug)]
pub struct OperationResult {
    pub status: OperationResultStatus,
}

#[derive(Deserialize, Debug)]
pub struct DeleteObject {
    pub id: i64,
}

pub async fn delete_object(
    table_name: &str,
    State(state): State<Arc<AppState>>,
    Json(delete_object): Json<DeleteObject>,
) -> Json<OperationResult> {

    match sqlx::query(format!("DELETE FROM {table_name} WHERE id = $1 RETURNING id").as_str())
        .bind(delete_object.id)
        .fetch_optional(&state.db_pool)
        .await
    {
        Ok(Some(_)) => Json(OperationResult { status: OperationResultStatus::Ok }),
        Ok(None) => Json(OperationResult { status: OperationResultStatus::NotFound }),
        Err(_) => Json(OperationResult { status: OperationResultStatus::Error }),
    }
}
