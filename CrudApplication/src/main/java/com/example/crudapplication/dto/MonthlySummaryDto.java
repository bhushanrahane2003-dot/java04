package com.example.crudapplication.dto;

import java.time.LocalDate;

/**
 * Monthly attendance summary including working days and attendance percentage.
 */
public record MonthlySummaryDto(
        int month,
        int year,
        String monthLabel,
        LocalDate startDate,
        LocalDate endDate,
        long workingDaysInMonth,
        double effectiveWorkingDays,
        long totalEmployees,
        long totalRecords,
        long presentCount,
        long absentCount,
        long halfDayCount,
        long leaveCount,
        long wfhCount,
        long holidayCount,
        long lateCheckinCount,
        long earlyCheckoutCount,
        long underworkedCount,
        double totalWorkingHours,
        double averageWorkingHours,
        double attendancePercentage,
        LeavePolicy leavePolicy
) {
}
