package com.example.crudapplication.dto;

/**
 * Policy controlling how approved Leave days affect the Attendance Percentage denominator.
 */
public enum LeavePolicy {
    EXCLUDE("Exclude Leave from Total Working Days (Excused)"),
    COUNT_AS_ABSENT("Count Leave in Total Working Days (Reduces Attendance %)");

    private final String description;

    LeavePolicy(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }

    public static LeavePolicy fromParam(String raw) {
        if (raw == null || raw.isBlank()) {
            return EXCLUDE;
        }
        String normalized = raw.trim().toUpperCase();
        if ("COUNT_AS_ABSENT".equals(normalized) || "ABSENT".equals(normalized)) {
            return COUNT_AS_ABSENT;
        }
        return EXCLUDE;
    }
}
