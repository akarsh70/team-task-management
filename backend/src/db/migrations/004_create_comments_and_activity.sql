CREATE TABLE IF NOT EXISTS task_comments (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_id    BIGINT UNSIGNED NOT NULL,
  user_id    BIGINT UNSIGNED NOT NULL,
  body       TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Comments are listed per task, newest first.
  KEY idx_comments_task (task_id, created_at),
  KEY idx_comments_user (user_id),
  CONSTRAINT fk_comments_task FOREIGN KEY (task_id)
    REFERENCES tasks (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS activity_log (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  actor_id   BIGINT UNSIGNED NULL,
  action     VARCHAR(60) NOT NULL,
  metadata   JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Activity feed is read per project, newest first.
  KEY idx_activity_project (project_id, created_at),
  KEY idx_activity_actor (actor_id),
  CONSTRAINT fk_activity_project FOREIGN KEY (project_id)
    REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE,
  -- Keep the audit trail even if the actor's account is removed.
  CONSTRAINT fk_activity_actor FOREIGN KEY (actor_id)
    REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
