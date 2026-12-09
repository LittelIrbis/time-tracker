use std::sync::Arc;
use axum::response::Json;

use axum::extract::{State, Path};
use serde::Serialize;

use crate::AppState;


#[derive(Serialize)]
pub struct ProjectStats {
    pub total_tasks: i64,
    pub completed_tasks: i64,
}

pub async fn get_project_stats(
    State(state): State<Arc<AppState>>,
    Path(project_id): Path<i64>,
) -> Json<ProjectStats> {
    
    let stats: (i64, i64) = sqlx::query_as(
        "SELECT \
         COUNT(*) as total, \
         COUNT(*) FILTER (WHERE is_completed = true) as completed \
         FROM tasks WHERE project_id = $1"
    )
        .bind(project_id)
        .fetch_one(&state.db_pool)
        .await
        .unwrap();

    Json(ProjectStats {
        total_tasks: stats.0,
        completed_tasks: stats.1,
    })
}
