use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation;
use crate::app::operation::{OperationResult, DeleteObject};

pub async fn delete_record(
    state: State<Arc<AppState>>,
    delete_record: Json<DeleteObject>,
) -> Json<OperationResult> {
    operation::delete_object("records", state, delete_record).await
}
