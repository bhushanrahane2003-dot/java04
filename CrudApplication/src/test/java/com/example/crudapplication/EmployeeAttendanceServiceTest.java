package com.example.crudapplication;

import com.example.crudapplication.config.AttendanceProperties;
import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.Employee;
import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.exception.BusinessRuleException;
import com.example.crudapplication.exception.DuplicateResourceException;
import com.example.crudapplication.repository.EmployeeAttendanceRepository;
import com.example.crudapplication.repository.EmployeeRepository;
import com.example.crudapplication.service.AttendanceCalculationHelper;
import com.example.crudapplication.service.EmployeeAttendanceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmployeeAttendanceServiceTest {

    @Mock
    private EmployeeAttendanceRepository attendanceRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    private EmployeeAttendanceService service;

    @BeforeEach
    void setUp() {
        AttendanceProperties props = new AttendanceProperties();
        AttendanceCalculationHelper helper = new AttendanceCalculationHelper(props);
        service = new EmployeeAttendanceService(attendanceRepository, employeeRepository, helper);
    }

    @Test
    void rejectsDuplicateEmployeeAndDate() {
        EmployeeAttendance payload = new EmployeeAttendance(
                "emp001", "Aarav Sharma", "Engineering",
                LocalDate.of(2026, 12, 20),
                LocalTime.of(9, 15), LocalTime.of(18, 0),
                AttendanceStatus.PRESENT, null
        );
        when(attendanceRepository.existsByEmployeeIdIgnoreCaseAndAttendanceDate("EMP001", LocalDate.of(2026, 12, 20)))
                .thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> service.createAttendance(payload));
    }

    @Test
    void rejectsCheckInTimeOnAbsentOrHoliday() {
        EmployeeAttendance absent = new EmployeeAttendance(
                "EMP001", "Aarav Sharma", "Engineering",
                LocalDate.of(2026, 12, 20),
                LocalTime.of(9, 30), null,
                AttendanceStatus.ABSENT, "Sick"
        );
        assertThrows(BusinessRuleException.class, () -> service.createAttendance(absent));

        EmployeeAttendance holiday = new EmployeeAttendance(
                "EMP001", "Aarav Sharma", "Engineering",
                LocalDate.of(2026, 12, 25),
                LocalTime.of(9, 30), LocalTime.of(18, 0),
                AttendanceStatus.HOLIDAY, "Christmas"
        );
        assertThrows(BusinessRuleException.class, () -> service.createAttendance(holiday));
    }

    @Test
    void rejectsCheckOutEarlierThanCheckIn() {
        EmployeeAttendance invalid = new EmployeeAttendance(
                "EMP001", "Aarav Sharma", "Engineering",
                LocalDate.of(2026, 12, 20),
                LocalTime.of(18, 0), LocalTime.of(9, 0),
                AttendanceStatus.PRESENT, null
        );
        assertThrows(BusinessRuleException.class, () -> service.createAttendance(invalid));
    }

    @Test
    void createsRecordAndComputesHoursAndFlags() {
        EmployeeAttendance payload = new EmployeeAttendance(
                "emp005", "Rohan Patil", "Product",
                LocalDate.of(2026, 12, 20),
                LocalTime.of(9, 45), LocalTime.of(18, 15),
                AttendanceStatus.WORK_FROM_HOME, "WFH sprint"
        );
        when(attendanceRepository.existsByEmployeeIdIgnoreCaseAndAttendanceDate("EMP005", LocalDate.of(2026, 12, 20)))
                .thenReturn(false);
        when(employeeRepository.findById("EMP005")).thenReturn(Optional.empty());
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> inv.getArgument(0));
        when(attendanceRepository.save(any(EmployeeAttendance.class))).thenAnswer(inv -> {
            EmployeeAttendance saved = inv.getArgument(0);
            saved.setAttendanceId(10L);
            return saved;
        });

        EmployeeAttendance created = service.createAttendance(payload);
        assertEquals("EMP005", created.getEmployeeId());
        assertEquals(8.5, created.getTotalWorkingHours());
        assertTrue(created.isLateCheckin());
        assertEquals(15L, created.getLateMinutes());
    }
}
