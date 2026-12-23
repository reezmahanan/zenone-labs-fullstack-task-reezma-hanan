package com.zenone.taskflow.repository;

import com.zenone.taskflow.entity.Task;
import com.zenone.taskflow.entity.TaskPriority;
import com.zenone.taskflow.entity.TaskStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    Optional<Task> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    long countByUserIdAndStatus(Long userId, TaskStatus status);

    long countByUserIdAndPriority(Long userId, TaskPriority priority);

    long countByUserIdAndStatusNotAndDueDateBefore(
            Long userId,
            TaskStatus excludedStatus,
            LocalDate date);

    List<Task> findByUserIdAndStatusNotAndDueDateGreaterThanEqualOrderByDueDateAscIdAsc(
            Long userId,
            TaskStatus excludedStatus,
            LocalDate fromDate,
            Pageable pageable);

    List<Task> findByUserIdOrderByCreatedAtDescIdDesc(Long userId, Pageable pageable);
}
