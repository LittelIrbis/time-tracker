use std::sync::Arc;

use serde::{Deserialize, Serialize};
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use super::base::Tag;


#[derive(Deserialize)]
pub struct UpdateTag {
    pub id: i64,
    pub new_name: Option<String>,
    pub new_color: Option<String>,
}

#[derive(Serialize)]
pub struct UpdateTagResult {
    pub operation_result: OperationResult,
    pub tag: Option<Tag>,
}

pub async fn update_tag(
    State(state): State<Arc<AppState>>,
    Json(update_tag): Json<UpdateTag>,
) -> Json<UpdateTagResult> {

    match sqlx::query_as::<_, Tag>(
        "UPDATE tags SET name = COALESCE($2, name), color = COALESCE($3, color), \
        WHERE id = $1 RETURNING id, name, color"
    )
        .bind(update_tag.id)
        .bind(update_tag.new_name)
        .bind(update_tag.new_color)
        .fetch_one(&state.db_pool)
        .await
    {
        Ok(tag) => Json(UpdateTagResult {
            operation_result: OperationResult { status: OperationResultStatus::Ok },
            tag: Some(tag),
        }),
        Err(sqlx::Error::RowNotFound) => Json(UpdateTagResult {
            operation_result: OperationResult { status: OperationResultStatus::NotFound },
            tag: None,
        }),
        Err(_) => Json(UpdateTagResult {
            operation_result: OperationResult { status: OperationResultStatus::Error },
            tag: None,
        }),
    }
}
