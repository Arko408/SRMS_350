USE srms;

CREATE TABLE IF NOT EXISTS schedule_windows (
  kind ENUM('registration','marks') NOT NULL,
  semester TINYINT NOT NULL,
  start_at DATETIME NOT NULL,   -- stored in UTC
  end_at DATETIME NOT NULL,     -- stored in UTC
  PRIMARY KEY (kind, semester)
);
