use std::sync::Arc;

use axum::response::Json;
use axum::extract::State;

use crate::AppState;
use super::base::Tag;


pub async fn list_tags(State(state): State<Arc<AppState>>) -> Json<Vec<Tag>> {
    let tags = sqlx::query_as::<_, Tag>("SELECT id, name, color FROM tags ORDER BY name")
        .fetch_all(&state.db_pool)
        .await
        .unwrap();

    Json(tags)
}
