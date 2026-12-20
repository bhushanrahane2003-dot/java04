package com.example.crudapplication.exception;

/**
 * Thrown when an operation would create a duplicate attendance record
 * for the same employee on the same date.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
