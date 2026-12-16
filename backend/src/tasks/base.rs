use chrono::{DateTime, Utc};
use serde::{Serialize, Deserialize};

use crate::tags::base::Tag;


#[derive(Serialize, Deserialize, sqlx::FromRow, Debug)]
pub struct Task {
    pub id: i64,
    pub name: String,
    pub start: DateTime<Utc>,
    pub end: Option<DateTime<Utc>>,
    pub project_id: Option<i64>,
    pub planned_until: Option<DateTime<Utc>>,
    pub is_completed: bool,
    #[sqlx(skip)]
    pub tags: Vec<Tag>,
}

#[derive(sqlx::FromRow)]
pub struct TaskToTag {
    pub task_id: i64,
    #[sqlx(flatten)]
    pub tag: Tag,
}
