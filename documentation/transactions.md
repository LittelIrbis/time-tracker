# Транзакции

В проекте транзакции исользуются в коде создания и обновления задач (`Task`) для безопасной
привязки тегов к новосозданной/обновлённой задачи. В таких операциях мы не хотим частичного
выполнения обновлений (e.g.: задача не создалась, но мы привязали к ней теги).

Код создания задачи:
```rust
// Создание транзакции
let mut tx = state.db_pool.begin().await.unwrap();

// Создаём задачу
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
    .fetch_one(&mut *tx)  // выполняем операцию в транзакции
    .await
    .unwrap();

// Создаём теги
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

// Делаем коммит, если его не сделать явно, то транзакция откатиться
tx.commit().await.unwrap();
```

Код обновления задачи:
```rust
// Создание транзакции
let mut tx = state.db_pool.begin().await.unwrap();

// Обновление задачи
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

// Обновление тегов
if let Some(new_tag_ids) = &new_tag_ids {
    // Удаление удалённых тегов
    sqlx::query("DELETE FROM task_tags WHERE task_id = $1 AND tag_id <> ALL($2)")
        .bind(task_id)
        .bind(new_tag_ids)
        .execute(&mut *tx)
        .await
        .unwrap();

    // Добавление добавленных тегов
    sqlx::query(
        "INSERT INTO task_tags (task_id, tag_id) SELECT $1, UNNEST($2::bigint[]) \
        ON CONFLICT (task_id, tag_id) DO NOTHING"
    )
        .bind(task_id)
        .bind(new_tag_ids)
        .execute(&mut *tx)
        .await
        .unwrap();
}

// Commit транзакции
tx.commit().await.unwrap();
```
