package com.example.crudapplication.exception;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thrown when an attendance payload or query violates domain business rules.
 */
public class BusinessRuleException extends RuntimeException {

    private final Map<String, String> fieldErrors;

    public BusinessRuleException(String message) {
        super(message);
        this.fieldErrors = Collections.emptyMap();
    }

    public BusinessRuleException(String message, Map<String, String> fieldErrors) {
        super(message);
        this.fieldErrors = fieldErrors != null
                ? Collections.unmodifiableMap(new LinkedHashMap<>(fieldErrors))
                : Collections.emptyMap();
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
