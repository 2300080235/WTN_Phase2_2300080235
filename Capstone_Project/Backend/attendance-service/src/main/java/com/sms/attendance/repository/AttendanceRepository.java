package com.sms.attendance.repository;

import com.sms.attendance.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {
    List<AttendanceRecord> findByStudentIdOrderByAttendanceDateDesc(Long studentId);
    List<AttendanceRecord> findByStudentIdAndCourseIdOrderByAttendanceDateDesc(Long studentId, Long courseId);
    List<AttendanceRecord> findByCourseIdOrderByAttendanceDateDesc(Long courseId);
    List<AttendanceRecord> findByCourseIdAndAttendanceDate(Long courseId, LocalDate attendanceDate);
    Optional<AttendanceRecord> findByStudentIdAndCourseIdAndAttendanceDate(Long studentId, Long courseId, LocalDate attendanceDate);
}
