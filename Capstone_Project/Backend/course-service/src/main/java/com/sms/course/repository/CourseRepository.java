package com.sms.course.repository;

import com.sms.course.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {
    Optional<Course> findByCodeIgnoreCase(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Course> findByDepartmentCodeIgnoreCase(String departmentCode);
    List<Course> findByFacultyId(Long facultyId);

    @Query("SELECT c FROM Course c WHERE " +
            "(:dept IS NULL OR UPPER(c.departmentCode) = UPPER(:dept)) AND " +
            "(:sem IS NULL OR c.semester = :sem) AND " +
            "(:q IS NULL OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%')) " +
            "OR LOWER(c.code) LIKE LOWER(CONCAT('%', :q, '%')))")
    List<Course> search(@Param("dept") String dept, @Param("sem") Integer sem, @Param("q") String q);
}
