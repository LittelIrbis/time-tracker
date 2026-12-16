use std::sync::Arc;

use chrono::{DateTime, Utc};
use serde::Deserialize;
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::tags::base::Tag;
use super::base::Task;


#[derive(Deserialize, Clone)]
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


#[cfg(test)]
mod tests {

    use super::*;

    use chrono::{TimeDelta, DurationRound};
    use sqlx::PgPool;

    use crate::app::state::AppState;

    /// Test that creating a task works correctly.
    ///
    /// Test checks that the returned from the function task has the same values as the input, and
    /// that the task is actually created in the database with the same values too
    #[sqlx::test]
    async fn create_task_works(pool: PgPool) {

        let state = Arc::new(AppState { db_pool: pool });

        let create_task_input = CreateTask {
            name: String::from("new task"),
            start: chrono::Utc::now().duration_trunc(TimeDelta::microseconds(1)).unwrap(),
            end: None,
            project_id: None,
            planned_until: None,
            tag_ids: None,
        };

        let created_task = create_task(State(state.clone()), Json(create_task_input.clone())).await;

        assert_eq!(created_task.name, create_task_input.name);
        assert_eq!(created_task.start, create_task_input.start);
        assert_eq!(created_task.end, create_task_input.end);
        assert_eq!(created_task.project_id, create_task_input.project_id);
        assert_eq!(created_task.planned_until, create_task_input.planned_until);

        let created_task_db = sqlx::query_as::<_, Task>(
            "SELECT id, name, start, \"end\", project_id, planned_until, is_completed \
            FROM tasks WHERE id = $1"
        )
            .bind(created_task.id)
            .fetch_one(&state.db_pool)
            .await
            .unwrap();

        assert_eq!(created_task_db.id, created_task.id);
        assert_eq!(created_task_db.name, created_task.name);
        assert_eq!(created_task_db.start, created_task.start);
        assert_eq!(created_task_db.end, created_task.end);
        assert_eq!(created_task_db.project_id, created_task.project_id);
        assert_eq!(created_task_db.planned_until, created_task.planned_until);
    }
}
