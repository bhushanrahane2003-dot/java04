package com.example.crudapplication.repository;

import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.EmployeeAttendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * Spring Data JPA repository for {@link EmployeeAttendance} entities.
 */
@Repository
public interface EmployeeAttendanceRepository extends JpaRepository<EmployeeAttendance, Long> {

    boolean existsByEmployeeIdIgnoreCaseAndAttendanceDate(String employeeId, LocalDate attendanceDate);

    boolean existsByEmployeeIdIgnoreCaseAndAttendanceDateAndAttendanceIdNot(
            String employeeId,
            LocalDate attendanceDate,
            Long attendanceId
    );

    List<EmployeeAttendance> findByEmployeeNameContainingIgnoreCaseOrEmployeeIdContainingIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(
            String employeeName,
            String employeeId
    );

    List<EmployeeAttendance> findByAttendanceStatusOrderByAttendanceDateDescAttendanceIdDesc(
            AttendanceStatus attendanceStatus
    );

    List<EmployeeAttendance> findByAttendanceStatusAndDepartmentIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(
            AttendanceStatus attendanceStatus,
            String department
    );

    List<EmployeeAttendance> findByDepartmentIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(
            String department
    );

    List<EmployeeAttendance> findByAttendanceDateOrderByEmployeeNameAsc(LocalDate attendanceDate);

    List<EmployeeAttendance> findByAttendanceDateBetweenOrderByAttendanceDateDescAttendanceIdDesc(
            LocalDate startDate,
            LocalDate endDate
    );

    List<EmployeeAttendance> findByEmployeeIdIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(
            String employeeId
    );

    List<EmployeeAttendance> findByEmployeeIdIgnoreCaseAndAttendanceDateBetweenOrderByAttendanceDateDescAttendanceIdDesc(
            String employeeId,
            LocalDate startDate,
            LocalDate endDate
    );
}
