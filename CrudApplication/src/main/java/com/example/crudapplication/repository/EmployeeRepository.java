package com.example.crudapplication.repository;

import com.example.crudapplication.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA repository for {@link Employee} master records.
 */
@Repository
public interface EmployeeRepository extends JpaRepository<Employee, String> {

    List<Employee> findAllByOrderByEmployeeNameAsc();
}
