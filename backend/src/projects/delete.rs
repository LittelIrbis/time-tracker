use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation;
use crate::app::operation::{OperationResult, DeleteObject};


pub async fn delete_project(
    state: State<Arc<AppState>>,
    delete_project: Json<DeleteObject>,
) -> Json<OperationResult> {
    operation::delete_object("projects", state, delete_project).await
}
