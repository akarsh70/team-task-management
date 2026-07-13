CREATE TABLE IF NOT EXISTS tasks (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id  BIGINT UNSIGNED NOT NULL,
  title       VARCHAR(200) NOT NULL,
  description TEXT NULL,
  status      ENUM('todo','in_progress','review','done') NOT NULL DEFAULT 'todo',
  priority    ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  assignee_id BIGINT UNSIGNED NULL,
  due_date    DATETIME NULL,
  position    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Board queries fetch a project's column ordered by position.
  KEY idx_tasks_board (project_id, status, position),
  -- Filtering a project's tasks by assignee.
  KEY idx_tasks_assignee (project_id, assignee_id),
  -- The reminder job scans by due_date across projects.
  KEY idx_tasks_due_date (due_date),
  CONSTRAINT fk_tasks_project FOREIGN KEY (project_id)
    REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id)
    REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
