use std::sync::Arc;
use std::env;

use axum::routing;
use axum::routing::Router;
use axum::response::Json;
use serde_json::{Value, json};
use sqlx::postgres::{PgPoolOptions, Postgres};
use sqlx::pool::Pool;

mod tasks;
mod app;
mod projects;
mod tags;
mod records;
mod stats;

use tasks::list::list_tasks;
use tasks::create::create_task;
use tasks::update::update_task;
use tasks::delete::delete_task;

use projects::list::list_projects;
use projects::create::create_project;
use projects::update::update_project;
use projects::delete::delete_project;
use projects::stats::get_project_stats;

use tags::list::list_tags;
use tags::create::create_tag;
use tags::update::update_tag;
use tags::delete::delete_tag;

use records::list::list_records;
use records::create::create_record;
use records::stop::stop_record;
use records::update::update_record;
use records::delete::delete_record;

use stats::get::get_stats;
use app::state::AppState;


async fn get_health_live() -> Json<Value> {
    Json(json!({ "status": "ok" }))
}

fn create_router(app_state: Arc<AppState>) -> Router {
    Router::new()
        .route("/health/live", routing::get(get_health_live))
        .route("/tasks/list", routing::get(list_tasks))
        .route("/tasks/create", routing::post(create_task))
        .route("/tasks/update", routing::post(update_task))
        .route("/tasks/delete", routing::post(delete_task))

        .route("/projects/list", routing::get(list_projects))
        .route("/projects/create", routing::post(create_project))
        .route("/projects/update", routing::post(update_project))
        .route("/projects/delete", routing::post(delete_project))
        .route("/projects/{id}/stats", routing::get(get_project_stats))

        .route("/tags/list", routing::get(list_tags))
        .route("/tags/create", routing::post(create_tag))
        .route("/tags/update", routing::post(update_tag))
        .route("/tags/delete", routing::post(delete_tag))

        .route("/records/list", routing::get(list_records))
        .route("/records/create", routing::post(create_record))
        .route("/records/stop", routing::post(stop_record))
        .route("/records/update", routing::post(update_record))
        .route("/records/delete", routing::post(delete_record))

        .route("/stats/get", routing::get(get_stats))

        .with_state(app_state)
}

async fn get_db_pool() -> Result<Pool<Postgres>, sqlx::Error> {
    Ok(PgPoolOptions::new().connect(&env::var("DATABASE_URL").expect(
        "You must set \"DATABASE_URL\" environment variable"
    )).await?)
}

#[tokio::main]
async fn main() {

    dotenvy::dotenv().ok();

    let app_state = Arc::new(AppState {
        db_pool: get_db_pool().await.unwrap(),
    });

    let app = create_router(app_state);
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8002").await.expect(
        "Cannot set up TCP listener"
    );

    axum::serve(listener, app).await.expect("Cannot set up axum server");
}
