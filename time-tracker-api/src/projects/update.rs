use std::sync::Arc;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use super::base::Project;


#[derive(Deserialize)]
pub struct UpdateProject {
    pub id: i64,
    pub new_name: Option<String>,
    pub new_color: Option<String>,
    pub new_default_deadline: Option<DateTime<Utc>>,
    pub new_description: Option<String>,
}

#[derive(Serialize)]
pub struct UpdateProjectResult {
    pub operation_result: OperationResult,
    pub project: Option<Project>,
}

pub async fn update_project(
    State(state): State<Arc<AppState>>,
    Json(update_project): Json<UpdateProject>,
) -> Json<UpdateProjectResult> {

    match sqlx::query_as::<_, Project>(
        "UPDATE projects SET \
         name = COALESCE($2, name), \
         color = COALESCE($3, color), \
         default_deadline = COALESCE($4, default_deadline), \
         description = COALESCE($5, description) \
         WHERE id = $1 \
         RETURNING id, name, color, default_deadline, description"
    )
        .bind(update_project.id)
        .bind(update_project.new_name)
        .bind(update_project.new_color)
        .bind(update_project.new_default_deadline)
        .bind(update_project.new_description)
        .fetch_one(&state.db_pool)
        .await
    {
        Ok(project) => Json(UpdateProjectResult {
            operation_result: OperationResult { status: OperationResultStatus::Ok },
            project: Some(project),
        }),
        Err(sqlx::Error::RowNotFound) => Json(UpdateProjectResult {
            operation_result: OperationResult { status: OperationResultStatus::NotFound },
            project: None,
        }),
        Err(e) => {
            Json(UpdateProjectResult {
                operation_result: OperationResult { status: OperationResultStatus::Error },
                project: None,
            })
        }
    }
}
