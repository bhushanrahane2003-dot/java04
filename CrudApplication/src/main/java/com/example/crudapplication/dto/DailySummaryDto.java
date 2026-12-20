package com.example.crudapplication.dto;

import java.time.LocalDate;

/**
 * Daily attendance snapshot including present and absent percentages.
 */
public record DailySummaryDto(
        LocalDate date,
        String dayOfWeek,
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
        double presentPercentage,
        double absentPercentage,
        double totalWorkingHours,
        double averageWorkingHours
) {
}
