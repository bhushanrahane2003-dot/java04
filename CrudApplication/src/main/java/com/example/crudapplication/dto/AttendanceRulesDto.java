package com.example.crudapplication.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Exposes configurable office timing and attendance calculation rules to clients.
 */
public record AttendanceRulesDto(
        String officeStartTime,
        String officeEndTime,
        double expectedWorkingHours,
        double halfDayExpectedHours,
        String weeklyOff,
        List<LocalDate> publicHolidays,
        String attendancePercentageFormula
) {
}
