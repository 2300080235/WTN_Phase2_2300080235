package com.sms.result.repository;

import com.sms.result.entity.ResultRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResultRepository extends JpaRepository<ResultRecord, Long> {
    List<ResultRecord> findByStudentIdOrderBySemesterAscCourseCodeAsc(Long studentId);
    List<ResultRecord> findByStudentIdAndSemesterOrderByCourseCodeAsc(Long studentId, Integer semester);
    List<ResultRecord> findByCourseIdOrderByTotalMarksDesc(Long courseId);
    List<ResultRecord> findByCourseIdAndSemesterOrderByTotalMarksDesc(Long courseId, Integer semester);
    Optional<ResultRecord> findByStudentIdAndCourseIdAndSemester(Long studentId, Long courseId, Integer semester);
}
