package com.example.crudapplication.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Allowed attendance statuses for an employee attendance record.
 */
public enum AttendanceStatus {
    PRESENT("Present", 1.0),
    ABSENT("Absent", 0.0),
    HALF_DAY("Half-Day", 0.5),
    LEAVE("Leave", 0.0),
    WORK_FROM_HOME("Work From Home", 1.0),
    HOLIDAY("Holiday", 0.0);

    private final String label;
    private final double attendanceCredit;

    AttendanceStatus(String label, double attendanceCredit) {
        this.label = label;
        this.attendanceCredit = attendanceCredit;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    public double getAttendanceCredit() {
        return attendanceCredit;
    }

    public boolean disallowsCheckTimes() {
        return this == ABSENT || this == HOLIDAY;
    }

    public boolean isWorkingStatus() {
        return this == PRESENT || this == HALF_DAY || this == WORK_FROM_HOME;
    }

    /**
     * Parses either the display label (e.g. "Half-Day", "Work From Home"), enum name,
     * or common shorthand ("WFH"), case-insensitively.
     */
    @JsonCreator
    public static AttendanceStatus fromValue(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.trim();
        if ("WFH".equalsIgnoreCase(normalized)) {
            return WORK_FROM_HOME;
        }
        for (AttendanceStatus status : values()) {
            if (status.label.equalsIgnoreCase(normalized) || status.name().equalsIgnoreCase(normalized)) {
                return status;
            }
        }
        throw new IllegalArgumentException(
                "Invalid attendance status '" + value
                        + "'. Allowed values: Present, Absent, Half-Day, Leave, Work From Home, Holiday");
    }
}
