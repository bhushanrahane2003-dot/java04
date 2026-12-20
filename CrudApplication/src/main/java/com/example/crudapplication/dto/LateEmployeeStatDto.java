package com.example.crudapplication.dto;

/**
 * Per-employee late check-in and early check-out totals.
 */
public record LateEmployeeStatDto(
        String employeeId,
        String employeeName,
        String department,
        long lateArrivalsCount,
        long totalLateMinutes,
        long earlyCheckoutsCount,
        long totalEarlyCheckoutMinutes
) {
}
