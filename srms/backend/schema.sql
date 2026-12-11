CREATE DATABASE IF NOT EXISTS srms CHARACTER SET utf8mb4;
USE srms;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('admin','teacher','student') NOT NULL
);

CREATE TABLE IF NOT EXISTS teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  roll VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  credit DECIMAL(3,1) NOT NULL,
  type ENUM('theory','lab') NOT NULL DEFAULT 'theory',
  semester TINYINT NOT NULL CHECK (semester BETWEEN 1 AND 8)
);

CREATE TABLE IF NOT EXISTS teacher_courses (
  teacher_id INT NOT NULL,
  course_id INT NOT NULL,
  PRIMARY KEY (teacher_id, course_id),
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS registrations (
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  PRIMARY KEY (student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS marks (
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  attendance DECIMAL(5,2) NULL,   -- out of 10
  class_eval DECIMAL(5,2) NULL,   -- out of 10
  tt1 DECIMAL(5,2) NULL,          -- out of 20
  tt2 DECIMAL(5,2) NULL,          -- out of 20
  final_exam DECIMAL(5,2) NULL,   -- out of 60
  PRIMARY KEY (student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS schedule_windows (
  kind ENUM('registration','marks') NOT NULL,
  semester TINYINT NOT NULL,
  start_at DATETIME NOT NULL,   -- stored in UTC
  end_at DATETIME NOT NULL,     -- stored in UTC
  PRIMARY KEY (kind, semester)
);
