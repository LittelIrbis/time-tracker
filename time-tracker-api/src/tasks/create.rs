use std::sync::Arc;

use chrono::{DateTime, Utc};
use serde::Deserialize;
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::tags::base::Tag;
use super::base::Task;


#[derive(Deserialize)]
pub struct CreateTask {
    pub name: String,
    pub start: DateTime<Utc>,
    pub end: Option<DateTime<Utc>>,
    pub project_id: Option<i64>,
    pub planned_until: Option<DateTime<Utc>>,
    pub tag_ids: Option<Vec<i64>>,
}

pub async fn create_task(
    State(state): State<Arc<AppState>>,
    Json(create_task): Json<CreateTask>,
) -> Json<Task> {

    let mut tx = state.db_pool.begin().await.unwrap();

    let mut new_task: Task = sqlx::query_as(
        "INSERT INTO tasks (name, start, \"end\", project_id, planned_until) \
         VALUES ($1, $2, $3, $4, $5) \
         RETURNING id, name, start, \"end\", project_id, planned_until, is_completed"
    )
        .bind(create_task.name)
        .bind(create_task.start)
        .bind(create_task.end)
        .bind(create_task.project_id)
        .bind(create_task.planned_until)
        .fetch_one(&mut *tx)
        .await
        .unwrap();

    new_task.tags = sqlx::query_as::<_, Tag>(
        "WITH inserted AS ( \
            INSERT INTO task_tags (task_id, tag_id) \
            SELECT $1, UNNEST($2::bigint[]) \
            RETURNING tag_id \
        ) \
        SELECT tags.id, tags.name, tags.color \
        FROM inserted \
        JOIN tags ON tags.id = inserted.tag_id
        ORDER BY tags.name"
    )
        .bind(new_task.id)
        .bind(create_task.tag_ids)
        .fetch_all(&mut *tx)
        .await
        .unwrap();

    tx.commit().await.unwrap();

    Json(new_task)
}
