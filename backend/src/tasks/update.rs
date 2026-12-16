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


#[cfg(test)]
mod tests {

    use super::*;

    use chrono::{TimeDelta, DurationRound};
    use sqlx::PgPool;

    use crate::app::state::AppState;

    async fn create_tasks(pool: &PgPool) -> Vec<Task> {
        // we should truncate due to Postgres stores timestamps with microsecond precision, while
        // chrono uses nanoseconds
        let now = chrono::Utc::now().duration_trunc(TimeDelta::microseconds(1)).unwrap();

        let tasks = vec![
            Task {
                id: 1,
                name: String::from("first"),
                start: now,
                end: None,
                project_id: None,
                planned_until: None,
                is_completed: false,
                tags: vec![],
            },
            Task {
                id: 2,
                name: String::from("second"),
                start: now,
                end: Some(now + chrono::Duration::hours(1)),
                project_id: None,
                planned_until: None,
                is_completed: false,
                tags: vec![],
            },
        ];

        for task in &tasks {
            sqlx::query(
                "INSERT INTO tasks \
                (id, name, start, \"end\", project_id, planned_until, is_completed) \
                VALUES ($1, $2, $3, $4, $5, $6, $7)"
            )
                .bind(task.id)
                .bind(&task.name)
                .bind(task.start)
                .bind(task.end)
                .bind(task.project_id)
                .bind(task.planned_until)
                .bind(task.is_completed)
                .execute(pool)
                .await
                .unwrap();
        }

        tasks
    }

    /// Test that updating a task works correctly.
    ///
    /// Test checks that the returned from the function task has the same values as the input, and
    /// that the task is actually updated in the database with the same values too
    #[sqlx::test]
    async fn update_works(pool: PgPool) {

        let db_tasks = create_tasks(&pool).await;

        let state = Arc::new(AppState { db_pool: pool });

        let target_task_id = db_tasks[0].id;
        let new_task_name = "updated";
        let new_is_completed = true;

        let update_task_input = UpdateTask {
            id: target_task_id,
            new_name: Some(String::from(new_task_name)),
            new_start: None,
            new_end: None,
            new_project_id: None,
            new_planned_until: None,
            new_is_completed: Some(new_is_completed),
            new_tag_ids: None,
        };

        let updated_task = update_task(State(state.clone()), Json(update_task_input)).await;

        assert_eq!(updated_task.operation_result.status, OperationResultStatus::Ok);
        assert!(updated_task.task.is_some());

        assert_eq!(updated_task.task.as_ref().unwrap().id, target_task_id);
        assert_eq!(updated_task.task.as_ref().unwrap().name, new_task_name);
        assert_eq!(updated_task.task.as_ref().unwrap().is_completed, new_is_completed);

        let target_task_db = sqlx::query_as::<_, Task>(
            "SELECT id, name, start, \"end\", project_id, planned_until, is_completed \
            FROM tasks WHERE id = $1"
        )
            .bind(target_task_id)
            .fetch_one(&state.db_pool)
            .await
            .unwrap();

        assert_eq!(updated_task.task.as_ref().unwrap().id, target_task_db.id);
        assert_eq!(updated_task.task.as_ref().unwrap().name, target_task_db.name);
        assert_eq!(updated_task.task.as_ref().unwrap().is_completed, target_task_db.is_completed);
    }
}
