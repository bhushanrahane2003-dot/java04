package com.example.crudapplication;

import com.example.crudapplication.config.AttendanceProperties;
import com.example.crudapplication.dto.LeavePolicy;
import com.example.crudapplication.entity.AttendanceStatus;
import com.example.crudapplication.entity.EmployeeAttendance;
import com.example.crudapplication.service.AttendanceCalculationHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AttendanceCalculationHelperTest {

    private AttendanceCalculationHelper helper;

    @BeforeEach
    void setUp() {
        AttendanceProperties props = new AttendanceProperties();
        props.setStartTime(LocalTime.of(9, 30));
        props.setEndTime(LocalTime.of(18, 0));
        props.setExpectedWorkingHours(8.0);
        props.setHalfDayExpectedHours(4.0);
        props.setWeeklyOff(DayOfWeek.SUNDAY);
        props.setPublicHolidays(List.of(LocalDate.of(2026, 12, 25)));
        helper = new AttendanceCalculationHelper(props);
    }

    @Test
    void calculatesWorkingHoursLateCheckinAndEarlyCheckout() {
        EmployeeAttendance record = new EmployeeAttendance(
                "EMP001", "Aarav Sharma", "Engineering",
                LocalDate.of(2026, 12, 14),
                LocalTime.of(9, 45),
                LocalTime.of(17, 15),
                AttendanceStatus.PRESENT,
                "Traffic delay"
        );
        helper.applyCalculations(record);

        assertEquals(7.5, record.getTotalWorkingHours());
        assertTrue(record.isLateCheckin());
        assertEquals(15L, record.getLateMinutes());
        assertTrue(record.isEarlyCheckout());
        assertEquals(45L, record.getEarlyCheckoutMinutes());
        assertTrue(record.isUnderworked());
    }

    @Test
    void handlesHalfDayWithoutFlaggingEarlyCheckoutOrUnderworked() {
        EmployeeAttendance halfDay = new EmployeeAttendance(
                "EMP002", "Neha Kulkarni", "Finance",
                LocalDate.of(2026, 12, 14),
                LocalTime.of(9, 15),
                LocalTime.of(13, 30),
                AttendanceStatus.HALF_DAY,
                "Half day"
        );
        helper.applyCalculations(halfDay);

        assertEquals(4.25, halfDay.getTotalWorkingHours());
        assertFalse(halfDay.isLateCheckin());
        assertFalse(halfDay.isEarlyCheckout());
        assertFalse(halfDay.isUnderworked());
    }

    @Test
    void calculatesWorkingDaysExcludingSundaysAndPublicHolidaysAndAppliesLeavePolicy() {
        // 2026-12-21 (Mon) to 2026-12-27 (Sun): 7 calendar days -> minus Sun (Dec 27) & Holiday (Dec 25) = 5 working days
        LocalDate start = LocalDate.of(2026, 12, 21);
        LocalDate end = LocalDate.of(2026, 12, 27);
        Set<LocalDate> holidays = Set.of(LocalDate.of(2026, 12, 25));

        long workingDays = helper.countWorkingDays(start, end, holidays);
        assertEquals(5L, workingDays);

        List<EmployeeAttendance> records = List.of(
                new EmployeeAttendance("EMP001", "Aarav", "Eng", LocalDate.of(2026, 12, 21), LocalTime.of(9, 20), LocalTime.of(18, 5), AttendanceStatus.PRESENT, null),
                new EmployeeAttendance("EMP001", "Aarav", "Eng", LocalDate.of(2026, 12, 22), LocalTime.of(9, 20), LocalTime.of(18, 5), AttendanceStatus.WORK_FROM_HOME, null),
                new EmployeeAttendance("EMP001", "Aarav", "Eng", LocalDate.of(2026, 12, 23), LocalTime.of(9, 20), LocalTime.of(13, 30), AttendanceStatus.HALF_DAY, null),
                new EmployeeAttendance("EMP001", "Aarav", "Eng", LocalDate.of(2026, 12, 24), null, null, AttendanceStatus.LEAVE, "Personal")
        );

        double presentEq = helper.sumPresentEquivalentDays(records);
        assertEquals(2.5, presentEq);

        double effectiveExclude = helper.calculateEffectiveWorkingDays(workingDays, 1L, LeavePolicy.EXCLUDE);
        assertEquals(4.0, effectiveExclude);
        assertEquals(62.5, helper.calculateAttendancePercentage(presentEq, effectiveExclude));

        double effectiveCountAsAbsent = helper.calculateEffectiveWorkingDays(workingDays, 1L, LeavePolicy.COUNT_AS_ABSENT);
        assertEquals(5.0, effectiveCountAsAbsent);
        assertEquals(50.0, helper.calculateAttendancePercentage(presentEq, effectiveCountAsAbsent));
    }
}
