package com.example.crudapplication.dto;

import java.time.LocalDate;

/**
 * Single data point in a 7-day or 30-day attendance trend series for Recharts visualization.
 */
public record AttendanceTrendPointDto(
        LocalDate date,
        String label,
        long present,
        long absent,
        long halfDay,
        long leave,
        long wfh,
        long holiday,
        long lateCheckins,
        long totalRecords,
        double averageWorkingHours
) {
}
