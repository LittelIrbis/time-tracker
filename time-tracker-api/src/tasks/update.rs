use std::sync::Arc;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use axum::response::Json;
use axum::extract::State;
use sqlx::PgConnection;

use crate::AppState;
use crate::app::operation::{OperationResult, OperationResultStatus};
use crate::tags::base::Tag;
use super::base::Task;


#[derive(Deserialize)]
pub struct UpdateTask {
    pub id: i64,
    pub new_name: Option<String>,
    pub new_start: Option<DateTime<Utc>>,
    pub new_end: Option<DateTime<Utc>>,
    pub new_project_id: Option<i64>,
    pub new_planned_until: Option<DateTime<Utc>>,
    pub new_is_completed: Option<bool>,
    pub new_tag_ids: Option<Vec<i64>>,
}

#[derive(Serialize)]
pub struct UpdateTaskResult {
    pub operation_result: OperationResult,
    pub task: Option<Task>,
}

async fn update_task_tags(conn: &mut PgConnection, task_id: i64, new_tag_ids: &Vec<i64>) {

    sqlx::query("DELETE FROM task_tags WHERE task_id = $1 AND tag_id <> ALL($2)")
        .bind(task_id)
        .bind(new_tag_ids)
        .execute(&mut *conn)
        .await
        .unwrap();

    sqlx::query(
        "INSERT INTO task_tags (task_id, tag_id) SELECT $1, UNNEST($2::bigint[]) \
        ON CONFLICT (task_id, tag_id) DO NOTHING"
    )
        .bind(task_id)
        .bind(new_tag_ids)
        .execute(&mut *conn)
        .await
        .unwrap();
}

pub async fn update_task(
    State(state): State<Arc<AppState>>,
    Json(update_task): Json<UpdateTask>,
) -> Json<UpdateTaskResult> {

    let mut tx = state.db_pool.begin().await.unwrap();

    let mut result = match sqlx::query_as::<_, Task>(
        "UPDATE tasks SET 
            name = COALESCE($2, name), \
            start = COALESCE($3, start), \
            \"end\" = COALESCE($4, \"end\"), \
            project_id = COALESCE($5, project_id), \
            planned_until = COALESCE($6, planned_until), \
            is_completed = COALESCE($7, is_completed) \
        WHERE id = $1 \
        RETURNING id, name, start, \"end\", project_id, planned_until, is_completed"
    )
        .bind(update_task.id)
        .bind(update_task.new_name)
        .bind(update_task.new_start)
        .bind(update_task.new_end)
        .bind(update_task.new_project_id)
        .bind(update_task.new_planned_until)
        .bind(update_task.new_is_completed)
        .fetch_one(&mut *tx)
        .await
    {
        Ok(task) => Json(UpdateTaskResult {
            operation_result: OperationResult { status: OperationResultStatus::Ok },
            task: Some(task),
        }),
        Err(sqlx::Error::RowNotFound) => Json(UpdateTaskResult {
            operation_result: OperationResult { status: OperationResultStatus::NotFound },
            task: None,
        }),
        Err(_) => Json(UpdateTaskResult {
            operation_result: OperationResult { status: OperationResultStatus::Error },
            task: None,
        }),
    };

    let new_tag_ids = &update_task.new_tag_ids;

    if let Some(new_tag_ids) = &new_tag_ids {
        update_task_tags(&mut tx, update_task.id, &new_tag_ids).await;
    }

    tx.commit().await.unwrap();

    let task = &mut result.task;

    if let Some(task) = task {
        task.tags = sqlx::query_as::<_, Tag>(
            "SELECT tags.id, tags.name, tags.color \
            FROM task_tags \
            JOIN tags ON tags.id = task_tags.tag_id \
            WHERE task_tags.task_id = $1 \
            ORDER BY tags.name"
        )
            .bind(task.id)
            .fetch_all(&state.db_pool)
            .await
            .unwrap();
    }

    result
}
