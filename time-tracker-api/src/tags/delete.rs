use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation;
use crate::app::operation::{OperationResult, DeleteObject};


pub async fn delete_tag(
    state: State<Arc<AppState>>,
    delete_tag: Json<DeleteObject>,
) -> Json<OperationResult> {
    operation::delete_object("tags", state, delete_tag).await
}
