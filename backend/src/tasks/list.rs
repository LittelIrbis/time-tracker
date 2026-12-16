use std::collections::HashMap;
use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use crate::tags::base::Tag;
use crate::tasks::base::TaskToTag;
use super::base::Task;


pub async fn list_tasks(State(state): State<Arc<AppState>>) -> Json<Vec<Task>> {

    let mut tasks = sqlx::query_as::<_, Task>(
        "SELECT id, name, start, \"end\", project_id, planned_until, is_completed \
        FROM tasks ORDER BY id"
    )
        .fetch_all(&state.db_pool)
        .await
        .unwrap();

    let tasks_to_tags: Vec<TaskToTag> = sqlx::query_as(
        "SELECT task_tags.task_id, task_tags.tag_id, tags.id, tags.name, tags.color FROM task_tags \
        JOIN tags ON tags.id = task_tags.tag_id ORDER BY tags.name"
    )
        .fetch_all(&state.db_pool)
        .await
        .unwrap();

    let mut tags_by_task: HashMap<i64, Vec<Tag>> = HashMap::new();

    for task_to_tag in tasks_to_tags {
        tags_by_task.entry(task_to_tag.task_id).or_default().push(task_to_tag.tag);
    }

    for task in &mut tasks {
        task.tags = tags_by_task.remove(&task.id).unwrap_or_default();
    }

    Json(tasks)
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

    /// Test that listing tasks works correctly.
    ///
    /// Test checks that the returned from the function tasks have the same values as the tasks in
    /// the database and that the number of tasks returned is the same as the number of tasks in
    /// the database
    #[sqlx::test]
    async fn list_all_exist_tasks_correctly(pool: PgPool) {

        let db_tasks = create_tasks(&pool).await;

        let state = Arc::new(AppState { db_pool: pool });

        let tasks = list_tasks(State(state)).await;

        assert_eq!(tasks.len(), db_tasks.len());

        for (task, db_task) in tasks.iter().zip(db_tasks.iter()) {
            assert_eq!(task.id, db_task.id);
            assert_eq!(task.name, db_task.name);
            assert_eq!(task.start, db_task.start);
            assert_eq!(task.end, db_task.end);
            assert_eq!(task.project_id, db_task.project_id);
            assert_eq!(task.planned_until, db_task.planned_until);
            assert_eq!(task.is_completed, db_task.is_completed);
        }
    }
}
