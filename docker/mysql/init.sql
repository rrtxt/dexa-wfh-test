-- Runs once, on the first start with an empty data volume.
-- The app user (MYSQL_USER) is created by the image; grant it each service's schema.
CREATE DATABASE IF NOT EXISTS auth_db;
CREATE DATABASE IF NOT EXISTS employee_db;
CREATE DATABASE IF NOT EXISTS attendance_db;

GRANT ALL PRIVILEGES ON auth_db.* TO 'wfh_app'@'%';
GRANT ALL PRIVILEGES ON employee_db.* TO 'wfh_app'@'%';
GRANT ALL PRIVILEGES ON attendance_db.* TO 'wfh_app'@'%';
FLUSH PRIVILEGES;
