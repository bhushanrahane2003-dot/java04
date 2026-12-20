package com.example.crudapplication.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Externalized configuration properties for office timings, expected working hours,
 * weekly off-days, and public holidays.
 */
@Component
@ConfigurationProperties(prefix = "attendance.office")
public class AttendanceProperties {

    private LocalTime startTime = LocalTime.of(9, 30);
    private LocalTime endTime = LocalTime.of(18, 0);
    private double expectedWorkingHours = 8.0;
    private double halfDayExpectedHours = 4.0;
    private DayOfWeek weeklyOff = DayOfWeek.SUNDAY;
    private List<LocalDate> publicHolidays = new ArrayList<>();

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public double getExpectedWorkingHours() {
        return expectedWorkingHours;
    }

    public void setExpectedWorkingHours(double expectedWorkingHours) {
        this.expectedWorkingHours = expectedWorkingHours;
    }

    public double getHalfDayExpectedHours() {
        return halfDayExpectedHours;
    }

    public void setHalfDayExpectedHours(double halfDayExpectedHours) {
        this.halfDayExpectedHours = halfDayExpectedHours;
    }

    public DayOfWeek getWeeklyOff() {
        return weeklyOff;
    }

    public void setWeeklyOff(DayOfWeek weeklyOff) {
        this.weeklyOff = weeklyOff;
    }

    public List<LocalDate> getPublicHolidays() {
        return publicHolidays;
    }

    public void setPublicHolidays(List<LocalDate> publicHolidays) {
        this.publicHolidays = publicHolidays != null ? publicHolidays : new ArrayList<>();
    }

    public boolean isWeeklyOff(LocalDate date) {
        return date != null && weeklyOff != null && date.getDayOfWeek() == weeklyOff;
    }

    public boolean isConfiguredPublicHoliday(LocalDate date) {
        return date != null && publicHolidays != null && publicHolidays.contains(date);
    }
}
