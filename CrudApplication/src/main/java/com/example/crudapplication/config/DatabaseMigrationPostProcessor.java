package com.example.crudapplication.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.Statement;

/**
 * Prepares existing PostgreSQL tables before Hibernate runs schema updates so
 * foreign keys, unique constraints, and non-null columns apply cleanly on upgrades.
 */
@Component
public class DatabaseMigrationPostProcessor implements BeanPostProcessor {

    private static final Logger log = LoggerFactory.getLogger(DatabaseMigrationPostProcessor.class);

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
        if (bean instanceof DataSource dataSource) {
            preparePostgreSqlSchema(dataSource);
        }
        return bean;
    }

    private void preparePostgreSqlSchema(DataSource dataSource) {
        try (Connection connection = dataSource.getConnection()) {
            DatabaseMetaData metaData = connection.getMetaData();
            String productName = metaData.getDatabaseProductName();
            if (productName == null || !productName.toLowerCase().contains("postgresql")) {
                return;
            }

            try (Statement statement = connection.createStatement()) {
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS employees (
                            employee_id VARCHAR(50) PRIMARY KEY,
                            employee_name VARCHAR(100) NOT NULL,
                            department VARCHAR(100) NOT NULL,
                            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                        )
                        """);

                if (tableExists(metaData, "employee_attendance")) {
                    statement.execute("""
                            INSERT INTO employees (employee_id, employee_name, department, created_at, updated_at)
                            SELECT DISTINCT ON (UPPER(TRIM(employee_id)))
                                   UPPER(TRIM(employee_id)),
                                   COALESCE(NULLIF(TRIM(employee_name), ''), 'Unknown'),
                                   COALESCE(NULLIF(TRIM(department), ''), 'General'),
                                   CURRENT_TIMESTAMP,
                                   CURRENT_TIMESTAMP
                            FROM employee_attendance
                            WHERE employee_id IS NOT NULL AND TRIM(employee_id) <> ''
                            ORDER BY UPPER(TRIM(employee_id)), attendance_id DESC
                            ON CONFLICT (employee_id) DO NOTHING
                            """);

                    statement.execute("""
                            UPDATE employee_attendance
                            SET employee_id = UPPER(TRIM(employee_id))
                            WHERE employee_id IS NOT NULL
                            """);

                    // Keep only the latest record if legacy rows had duplicate (employee_id, attendance_date).
                    statement.execute("""
                            DELETE FROM employee_attendance a
                            USING employee_attendance b
                            WHERE a.attendance_id < b.attendance_id
                              AND a.employee_id = b.employee_id
                              AND a.attendance_date = b.attendance_date
                            """);

                    // Refresh enum CHECK constraint so new Assignment 5 statuses (WORK_FROM_HOME, HOLIDAY) are allowed.
                    statement.execute("""
                            ALTER TABLE employee_attendance
                            DROP CONSTRAINT IF EXISTS employee_attendance_attendance_status_check
                            """);
                    statement.execute("""
                            ALTER TABLE employee_attendance
                            ALTER COLUMN attendance_status TYPE VARCHAR(25)
                            """);
                    statement.execute("""
                            ALTER TABLE employee_attendance
                            ADD CONSTRAINT employee_attendance_attendance_status_check
                            CHECK (attendance_status IN ('PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE', 'WORK_FROM_HOME', 'HOLIDAY'))
                            """);
                }
            }
        } catch (Exception ex) {
            log.warn("Pre-migration check skipped or partially applied: {}", ex.getMessage());
        }
    }

    private boolean tableExists(DatabaseMetaData metaData, String tableName) throws Exception {
        try (ResultSet rs = metaData.getTables(null, "public", tableName, new String[]{"TABLE"})) {
            return rs.next();
        }
    }
}
