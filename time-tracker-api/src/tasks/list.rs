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
