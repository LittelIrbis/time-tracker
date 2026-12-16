use serde::{Serialize, Deserialize};


#[derive(Serialize, Deserialize, sqlx::FromRow, Debug)]
pub struct Tag {
    pub id: i64,
    pub name: String,
    pub color: String,
}
