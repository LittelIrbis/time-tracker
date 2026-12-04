use std::sync::Arc;

use serde::Deserialize;
use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use super::base::Tag;


#[derive(Deserialize)]
pub struct CreateTag {
    pub name: String,
    pub color: String,
}

pub async fn create_tag(
    State(state): State<Arc<AppState>>,
    Json(create_tag): Json<CreateTag>,
) -> Json<Tag> {

    let new_tag: Tag =
        sqlx::query_as(
            "INSERT INTO tags (name, color) VALUES ($1, $2) RETURNING id, name, color"
        )
        .bind(create_tag.name)
        .bind(create_tag.color)
        .fetch_one(&state.db_pool)
        .await
        .unwrap();

    Json(new_tag)
}
