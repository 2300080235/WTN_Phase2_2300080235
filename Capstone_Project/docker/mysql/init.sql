-- Creates isolated databases for each Spring Boot microservice (Database-per-Service pattern)
CREATE DATABASE IF NOT EXISTS sms_auth_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS sms_student_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS sms_faculty_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS sms_course_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS sms_attendance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS sms_result_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON sms_auth_db.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON sms_student_db.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON sms_faculty_db.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON sms_course_db.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON sms_attendance_db.* TO 'root'@'%';
GRANT ALL PRIVILEGES ON sms_result_db.* TO 'root'@'%';
FLUSH PRIVILEGES;
