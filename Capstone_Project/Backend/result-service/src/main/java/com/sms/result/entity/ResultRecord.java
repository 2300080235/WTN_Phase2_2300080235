package com.sms.result.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "results", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"studentId", "courseId", "semester"})
})
public class ResultRecord {

    public enum ResultStatus {
        PASS, FAIL
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long studentId;

    @Column(length = 120)
    private String studentName;

    @Column(length = 30)
    private String studentRollNumber;

    @Column(length = 20)
    private String departmentCode;

    @Column(nullable = false)
    private Long courseId;

    @Column(nullable = false, length = 20)
    private String courseCode;

    @Column(nullable = false, length = 150)
    private String courseTitle;

    @Column(nullable = false)
    private Integer credits = 3;

    @Column(nullable = false)
    private Integer semester = 1;

    @Column(length = 20)
    private String academicYear = "2026-27";

    @Column(nullable = false)
    private Double internalMarks = 0.0; // out of 40

    @Column(nullable = false)
    private Double externalMarks = 0.0; // out of 60

    @Column(nullable = false)
    private Double totalMarks = 0.0; // out of 100

    @Column(nullable = false, length = 5)
    private String grade = "F";

    @Column(nullable = false)
    private Integer gradePoints = 0; // 10-point scale

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ResultStatus resultStatus = ResultStatus.PASS;

    @Column(length = 255)
    private String remarks;

    @Column(nullable = false)
    private Instant publishedAt = Instant.now();

    public ResultRecord() {}

    public void computeGrade() {
        double internal = Math.max(0.0, Math.min(40.0, this.internalMarks != null ? this.internalMarks : 0.0));
        double external = Math.max(0.0, Math.min(60.0, this.externalMarks != null ? this.externalMarks : 0.0));
        this.internalMarks = Math.round(internal * 10.0) / 10.0;
        this.externalMarks = Math.round(external * 10.0) / 10.0;
        this.totalMarks = Math.round((this.internalMarks + this.externalMarks) * 10.0) / 10.0;

        // Pass requires total >= 40 and external >= 21 (35% of 60)
        if (this.totalMarks < 40.0 || this.externalMarks < 21.0) {
            this.grade = "F";
            this.gradePoints = 0;
            this.resultStatus = ResultStatus.FAIL;
        } else if (this.totalMarks >= 90.0) {
            this.grade = "O";
            this.gradePoints = 10;
            this.resultStatus = ResultStatus.PASS;
        } else if (this.totalMarks >= 80.0) {
            this.grade = "A+";
            this.gradePoints = 9;
            this.resultStatus = ResultStatus.PASS;
        } else if (this.totalMarks >= 70.0) {
            this.grade = "A";
            this.gradePoints = 8;
            this.resultStatus = ResultStatus.PASS;
        } else if (this.totalMarks >= 60.0) {
            this.grade = "B+";
            this.gradePoints = 7;
            this.resultStatus = ResultStatus.PASS;
        } else if (this.totalMarks >= 50.0) {
            this.grade = "B";
            this.gradePoints = 6;
            this.resultStatus = ResultStatus.PASS;
        } else {
            this.grade = "C";
            this.gradePoints = 5;
            this.resultStatus = ResultStatus.PASS;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getStudentRollNumber() { return studentRollNumber; }
    public void setStudentRollNumber(String studentRollNumber) { this.studentRollNumber = studentRollNumber; }

    public String getDepartmentCode() { return departmentCode; }
    public void setDepartmentCode(String departmentCode) { this.departmentCode = departmentCode; }

    public Long getCourseId() { return courseId; }
    public void setCourseId(Long courseId) { this.courseId = courseId; }

    public String getCourseCode() { return courseCode; }
    public void setCourseCode(String courseCode) { this.courseCode = courseCode; }

    public String getCourseTitle() { return courseTitle; }
    public void setCourseTitle(String courseTitle) { this.courseTitle = courseTitle; }

    public Integer getCredits() { return credits; }
    public void setCredits(Integer credits) { this.credits = credits; }

    public Integer getSemester() { return semester; }
    public void setSemester(Integer semester) { this.semester = semester; }

    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }

    public Double getInternalMarks() { return internalMarks; }
    public void setInternalMarks(Double internalMarks) { this.internalMarks = internalMarks; }

    public Double getExternalMarks() { return externalMarks; }
    public void setExternalMarks(Double externalMarks) { this.externalMarks = externalMarks; }

    public Double getTotalMarks() { return totalMarks; }
    public void setTotalMarks(Double totalMarks) { this.totalMarks = totalMarks; }

    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }

    public Integer getGradePoints() { return gradePoints; }
    public void setGradePoints(Integer gradePoints) { this.gradePoints = gradePoints; }

    public ResultStatus getResultStatus() { return resultStatus; }
    public void setResultStatus(ResultStatus resultStatus) { this.resultStatus = resultStatus; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }

    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }
}
