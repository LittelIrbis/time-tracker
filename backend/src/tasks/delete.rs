use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::app::operation;
use crate::app::operation::{OperationResult, DeleteObject};


pub async fn delete_task(
    state: State<Arc<AppState>>,
    delete_task: Json<DeleteObject>,
) -> Json<OperationResult> {
    operation::delete_object("tasks", state, delete_task).await
}


#[cfg(test)]
mod tests {

    use super::*;

    use chrono::{TimeDelta, DurationRound};
    use sqlx::PgPool;

    use crate::app::operation::OperationResultStatus;
    use crate::app::state::AppState;
    use crate::tasks::base::Task;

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
            Task {
                id: 3,
                name: String::from("third"),
                start: now,
                end: Some(now + chrono::Duration::minutes(30)),
                project_id: None,
                planned_until: Some(now + chrono::Duration::hours(2)),
                is_completed: true,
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

    /// Test that deleting a task works correctly.
    ///
    /// Test checks that the operation result status is ok and that the task is actually deleted in
    /// the database
    #[sqlx::test]
    async fn delete_works(pool: PgPool) {

        let db_tasks = create_tasks(&pool).await;

        let state = Arc::new(AppState { db_pool: pool });

        let delete_task_input = DeleteObject {
            id: db_tasks[0].id,
        };

        let delete_result = delete_task(State(state.clone()), Json(delete_task_input)).await;

        assert_eq!(delete_result.status, OperationResultStatus::Ok);

        let new_db_tasks = sqlx::query_as::<_, Task>("SELECT * FROM tasks ORDER BY id")
            .fetch_all(&state.db_pool)
            .await
            .unwrap();

        assert_eq!(new_db_tasks.len(), db_tasks.len() - 1);
        assert_eq!(new_db_tasks[0].id, db_tasks[1].id);
        assert_eq!(new_db_tasks[1].id, db_tasks[2].id);
    }
}
