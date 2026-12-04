-- Добавляем новые колонки в таблицу tasks
ALTER TABLE tasks 
ADD COLUMN project_id bigint REFERENCES projects(id) ON DELETE SET NULL,
ADD COLUMN planned_until timestamptz,
ADD COLUMN is_completed boolean NOT NULL DEFAULT false;