package com.example.crudapplication.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Generic structured report payload returned by /api/reports/* and used for CSV/PDF export.
 */
public record ReportResponseDto(
        String reportType,
        String title,
        LocalDateTime generatedAt,
        LocalDate startDate,
        LocalDate endDate,
        LeavePolicy leavePolicy,
        Map<String, Object> summary,
        List<String> columns,
        List<Map<String, Object>> rows
) {
}
