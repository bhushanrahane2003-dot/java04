package com.example.crudapplication.service;

import com.example.crudapplication.exception.BusinessRuleException;
import com.example.crudapplication.exception.DuplicateResourceException;
import com.example.crudapplication.exception.ResourceNotFoundException;
import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.Employee;
import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.repository.EmployeeAttendanceRepository;
import com.example.crudapplication.repository.EmployeeRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Business logic layer for employee attendance CRUD, validation, duplicate prevention,
 * and filtering operations.
 */
@Service
@Transactional
public class EmployeeAttendanceService implements ApplicationRunner {

    private final EmployeeAttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final AttendanceCalculationHelper calculationHelper;

    public EmployeeAttendanceService(
            EmployeeAttendanceRepository attendanceRepository,
            EmployeeRepository employeeRepository,
            AttendanceCalculationHelper calculationHelper) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.calculationHelper = calculationHelper;
    }

    /**
     * Backfills derived fields and employee master entries for any pre-existing records on startup.
     */
    @Override
    public void run(ApplicationArguments args) {
        List<EmployeeAttendance> all = attendanceRepository.findAll();
        for (EmployeeAttendance record : all) {
            String normalizedId = normalizeEmployeeId(record.getEmployeeId());
            if (!normalizedId.equals(record.getEmployeeId())) {
                record.setEmployeeId(normalizedId);
            }
            upsertEmployee(normalizedId, record.getEmployeeName(), record.getDepartment());
            calculationHelper.applyCalculations(record);
            attendanceRepository.save(record);
        }
    }

    public EmployeeAttendance createAttendance(EmployeeAttendance attendance) {
        normalizePayload(attendance);
        validateBusinessRules(attendance);

        if (attendanceRepository.existsByEmployeeIdIgnoreCaseAndAttendanceDate(
                attendance.getEmployeeId(), attendance.getAttendanceDate())) {
            throw new DuplicateResourceException(
                    "Attendance record already exists for employee '" + attendance.getEmployeeId()
                            + "' on " + attendance.getAttendanceDate());
        }

        // Ensure JPA treats incoming POST payloads as new records even if an ID was supplied.
        attendance.setAttendanceId(null);
        upsertEmployee(attendance.getEmployeeId(), attendance.getEmployeeName(), attendance.getDepartment());
        calculationHelper.applyCalculations(attendance);

        EmployeeAttendance saved = attendanceRepository.save(attendance);
        calculationHelper.enrichTransientMetrics(saved);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> getAllAttendance() {
        return getAllAttendance("desc");
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> getAllAttendance(String sortDir) {
        Sort sort = buildAttendanceSort(sortDir);
        List<EmployeeAttendance> records = attendanceRepository.findAll(sort);
        records.forEach(calculationHelper::enrichTransientMetrics);
        return records;
    }

    @Transactional(readOnly = true)
    public Page<EmployeeAttendance> getAttendancePage(int page, int size, String sortDir) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        Pageable pageable = PageRequest.of(safePage, safeSize, buildAttendanceSort(sortDir));
        Page<EmployeeAttendance> result = attendanceRepository.findAll(pageable);
        result.getContent().forEach(calculationHelper::enrichTransientMetrics);
        return result;
    }

    @Transactional(readOnly = true)
    public EmployeeAttendance getAttendanceById(Long attendanceId) {
        EmployeeAttendance record = attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Attendance record not found with ID: " + attendanceId));
        calculationHelper.enrichTransientMetrics(record);
        return record;
    }

    public EmployeeAttendance updateAttendance(Long attendanceId, EmployeeAttendance updated) {
        EmployeeAttendance existing = getAttendanceById(attendanceId);
        normalizePayload(updated);
        validateBusinessRules(updated);

        if (attendanceRepository.existsByEmployeeIdIgnoreCaseAndAttendanceDateAndAttendanceIdNot(
                updated.getEmployeeId(), updated.getAttendanceDate(), attendanceId)) {
            throw new DuplicateResourceException(
                    "Another attendance record already exists for employee '" + updated.getEmployeeId()
                            + "' on " + updated.getAttendanceDate());
        }

        upsertEmployee(updated.getEmployeeId(), updated.getEmployeeName(), updated.getDepartment());

        existing.setEmployeeId(updated.getEmployeeId());
        existing.setEmployeeName(updated.getEmployeeName());
        existing.setDepartment(updated.getDepartment());
        existing.setAttendanceDate(updated.getAttendanceDate());
        existing.setCheckInTime(updated.getCheckInTime());
        existing.setCheckOutTime(updated.getCheckOutTime());
        existing.setAttendanceStatus(updated.getAttendanceStatus());
        existing.setRemarks(updated.getRemarks());
        calculationHelper.applyCalculations(existing);

        EmployeeAttendance saved = attendanceRepository.save(existing);
        calculationHelper.enrichTransientMetrics(saved);
        return saved;
    }

    public void deleteAttendance(Long attendanceId) {
        EmployeeAttendance existing = getAttendanceById(attendanceId);
        attendanceRepository.delete(existing);
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> searchByEmployeeNameOrId(String query) {
        if (query == null || query.isBlank()) {
            return getAllAttendance();
        }
        String trimmed = query.trim();
        List<EmployeeAttendance> records = attendanceRepository
                .findByEmployeeNameContainingIgnoreCaseOrEmployeeIdContainingIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(
                        trimmed, trimmed);
        records.forEach(calculationHelper::enrichTransientMetrics);
        return records;
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> filterAttendance(String statusRaw, String departmentRaw) {
        boolean hasStatus = statusRaw != null && !statusRaw.isBlank() && !"All".equalsIgnoreCase(statusRaw.trim());
        boolean hasDepartment = departmentRaw != null && !departmentRaw.isBlank()
                && !"All".equalsIgnoreCase(departmentRaw.trim());

        List<EmployeeAttendance> records;
        if (hasStatus && hasDepartment) {
            AttendanceStatus status = parseStatusOrThrow(statusRaw);
            records = attendanceRepository
                    .findByAttendanceStatusAndDepartmentIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(
                            status, departmentRaw.trim());
        } else if (hasStatus) {
            AttendanceStatus status = parseStatusOrThrow(statusRaw);
            records = attendanceRepository
                    .findByAttendanceStatusOrderByAttendanceDateDescAttendanceIdDesc(status);
        } else if (hasDepartment) {
            records = attendanceRepository
                    .findByDepartmentIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(departmentRaw.trim());
        } else {
            records = getAllAttendance();
        }
        records.forEach(calculationHelper::enrichTransientMetrics);
        return records;
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> getAttendanceByDateRange(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);
        List<EmployeeAttendance> records = attendanceRepository
                .findByAttendanceDateBetweenOrderByAttendanceDateDescAttendanceIdDesc(startDate, endDate);
        records.forEach(calculationHelper::enrichTransientMetrics);
        return records;
    }

    @Transactional(readOnly = true)
    public List<EmployeeAttendance> getAttendanceByEmployee(
            String employeeId,
            Integer month,
            Integer year,
            String statusRaw) {
        String normalizedId = normalizeEmployeeId(employeeId);
        List<EmployeeAttendance> records;
        if (month != null && year != null) {
            validateMonthAndYear(month, year);
            LocalDate start = LocalDate.of(year, month, 1);
            LocalDate end = start.withDayOfMonth(start.lengthOfMonth());
            records = attendanceRepository
                    .findByEmployeeIdIgnoreCaseAndAttendanceDateBetweenOrderByAttendanceDateDescAttendanceIdDesc(
                            normalizedId, start, end);
        } else {
            records = attendanceRepository
                    .findByEmployeeIdIgnoreCaseOrderByAttendanceDateDescAttendanceIdDesc(normalizedId);
        }

        if (statusRaw != null && !statusRaw.isBlank() && !"All".equalsIgnoreCase(statusRaw.trim())) {
            AttendanceStatus filterStatus = parseStatusOrThrow(statusRaw);
            records = records.stream()
                    .filter(r -> r.getAttendanceStatus() == filterStatus)
                    .toList();
        }

        records.forEach(calculationHelper::enrichTransientMetrics);
        return records;
    }

    @Transactional(readOnly = true)
    public List<Employee> getAllEmployees() {
        return employeeRepository.findAllByOrderByEmployeeNameAsc();
    }

    public void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null) {
            throw new BusinessRuleException("Both startDate and endDate are required.");
        }
        if (endDate.isBefore(startDate)) {
            Map<String, String> errors = new LinkedHashMap<>();
            errors.put("endDate", "End date cannot be earlier than start date.");
            throw new BusinessRuleException("End date cannot be earlier than start date.", errors);
        }
    }

    public void validateMonthAndYear(int month, int year) {
        if (month < 1 || month > 12) {
            throw new BusinessRuleException("Month must be between 1 and 12.");
        }
        if (year < 2000 || year > 2100) {
            throw new BusinessRuleException("Year must be between 2000 and 2100.");
        }
    }

    private AttendanceStatus parseStatusOrThrow(String statusRaw) {
        try {
            AttendanceStatus status = AttendanceStatus.fromValue(statusRaw);
            if (status == null) {
                throw new BusinessRuleException("Attendance status is required.");
            }
            return status;
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException(ex.getMessage());
        }
    }

    private void normalizePayload(EmployeeAttendance attendance) {
        if (attendance.getEmployeeId() != null) {
            attendance.setEmployeeId(normalizeEmployeeId(attendance.getEmployeeId()));
        }
        if (attendance.getEmployeeName() != null) {
            attendance.setEmployeeName(attendance.getEmployeeName().trim());
        }
        if (attendance.getDepartment() != null) {
            attendance.setDepartment(attendance.getDepartment().trim());
        }
        if (attendance.getRemarks() != null) {
            String trimmed = attendance.getRemarks().trim();
            attendance.setRemarks(trimmed.isEmpty() ? null : trimmed);
        }
    }

    private String normalizeEmployeeId(String employeeId) {
        return employeeId == null ? "" : employeeId.trim().toUpperCase();
    }

    private void validateBusinessRules(EmployeeAttendance attendance) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        AttendanceStatus status = attendance.getAttendanceStatus();

        if (status != null && status.disallowsCheckTimes()) {
            if (attendance.getCheckInTime() != null) {
                fieldErrors.put(
                        "checkInTime",
                        "Check-in time is not allowed when status is " + status.getLabel() + "."
                );
            }
            if (attendance.getCheckOutTime() != null) {
                fieldErrors.put(
                        "checkOutTime",
                        "Check-out time is not allowed when status is " + status.getLabel() + "."
                );
            }
        } else {
            if (attendance.getCheckOutTime() != null && attendance.getCheckInTime() == null) {
                fieldErrors.put("checkInTime", "Check-in time is required when check-out time is provided.");
            }
            if (attendance.getCheckInTime() != null && attendance.getCheckOutTime() != null
                    && !attendance.getCheckOutTime().isAfter(attendance.getCheckInTime())) {
                fieldErrors.put("checkOutTime", "Check-out time must be later than check-in time.");
            }
        }

        if (!fieldErrors.isEmpty()) {
            String summary = String.join(" ", fieldErrors.values());
            throw new BusinessRuleException(summary, fieldErrors);
        }
    }

    private void upsertEmployee(String employeeId, String employeeName, String department) {
        if (employeeId == null || employeeId.isBlank()) {
            return;
        }
        Employee employee = employeeRepository.findById(employeeId)
                .orElseGet(() -> new Employee(employeeId, employeeName, department));
        if (employeeName != null && !employeeName.isBlank()) {
            employee.setEmployeeName(employeeName);
        }
        if (department != null && !department.isBlank()) {
            employee.setDepartment(department);
        }
        employeeRepository.save(employee);
    }

    private Sort buildAttendanceSort(String sortDir) {
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(direction, "attendanceDate")
                .and(Sort.by(direction, "attendanceId"));
    }
}
