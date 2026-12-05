package com.example.crudapplication.service;

import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.exception.ResourceNotFoundException;
import com.example.crudapplication.repository.EmployeeAttendanceRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Business logic layer for managing employee attendance CRUD operations.
 */
@Service
@Transactional
public class EmployeeAttendanceService {

    private final EmployeeAttendanceRepository attendanceRepository;

    public EmployeeAttendanceService(EmployeeAttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    public EmployeeAttendance createAttendance(EmployeeAttendance attendance) {
        // Ensure JPA treats incoming POST payloads as new records even if an ID was supplied.
        attendance.setAttendanceId(null);
        return attendanceRepository.save(attendance);
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> getAllAttendance() {
        return attendanceRepository.findAll(
                Sort.by(Sort.Direction.DESC, "attendanceDate")
                        .and(Sort.by(Sort.Direction.DESC, "attendanceId")));
    }

    @Transactional(readOnly = true)
    public EmployeeAttendance getAttendanceById(Long attendanceId) {
        return attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Attendance record not found with ID: " + attendanceId));
    }

    public EmployeeAttendance updateAttendance(Long attendanceId, EmployeeAttendance updated) {
        EmployeeAttendance existing = getAttendanceById(attendanceId);
        existing.setEmployeeId(updated.getEmployeeId());
        existing.setEmployeeName(updated.getEmployeeName());
        existing.setDepartment(updated.getDepartment());
        existing.setAttendanceDate(updated.getAttendanceDate());
        existing.setCheckInTime(updated.getCheckInTime());
        existing.setCheckOutTime(updated.getCheckOutTime());
        existing.setAttendanceStatus(updated.getAttendanceStatus());
        existing.setRemarks(updated.getRemarks());
        return attendanceRepository.save(existing);
    }

    public void deleteAttendance(Long attendanceId) {
        EmployeeAttendance existing = getAttendanceById(attendanceId);
        attendanceRepository.delete(existing);
    }
}
