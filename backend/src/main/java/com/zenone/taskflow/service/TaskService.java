package com.zenone.taskflow.service;

import com.zenone.taskflow.dto.PageResponse;
import com.zenone.taskflow.dto.TaskRequest;
import com.zenone.taskflow.dto.TaskResponse;
import com.zenone.taskflow.dto.TaskStatusUpdateRequest;
import com.zenone.taskflow.dto.TaskSummaryResponse;
import com.zenone.taskflow.entity.Task;
import com.zenone.taskflow.entity.TaskPriority;
import com.zenone.taskflow.entity.TaskStatus;
import com.zenone.taskflow.entity.User;
import com.zenone.taskflow.exception.ResourceNotFoundException;
import com.zenone.taskflow.repository.TaskRepository;
import com.zenone.taskflow.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class TaskService {

    private static final String TASK_NOT_FOUND_MESSAGE = "Task not found";
    private static final String AUTH_REQUIRED_MESSAGE = "Authentication required";
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt",
            "updatedAt",
            "dueDate",
            "title",
            "priority",
            "status"
    );

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final int maxPageSize;
    private final int summaryLimit;

    public TaskService(
            TaskRepository taskRepository,
            UserRepository userRepository,
            @Value("${app.tasks.max-page-size:100}") int maxPageSize,
            @Value("${app.tasks.summary-limit:5}") int summaryLimit) {
        if (maxPageSize < 1) {
            throw new IllegalArgumentException("app.tasks.max-page-size must be at least 1");
        }
        if (summaryLimit < 1) {
            throw new IllegalArgumentException("app.tasks.summary-limit must be at least 1");
        }
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.maxPageSize = maxPageSize;
        this.summaryLimit = summaryLimit;
    }

    @Transactional
    public TaskResponse createTask(String userEmail, TaskRequest request) {
        User owner = getAuthenticatedUser(userEmail);

        Task task = new Task();
        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setStatus(request.status() != null ? request.status() : TaskStatus.TODO);
        task.setPriority(request.priority() != null ? request.priority() : TaskPriority.MEDIUM);
        task.setDueDate(request.dueDate());
        task.setUser(owner);

        Task saved = taskRepository.save(task);
        return TaskResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskResponse> getTasks(
            String userEmail,
            TaskStatus status,
            TaskPriority priority,
            String search,
            int page,
            int size,
            String sortBy,
            String sortDir) {
        User owner = getAuthenticatedUser(userEmail);

        if (page < 0) {
            throw new IllegalArgumentException("Page index must be 0 or greater");
        }
        if (size < 1 || size > maxPageSize) {
            throw new IllegalArgumentException("Page size must be between 1 and " + maxPageSize);
        }
        if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {
            throw new IllegalArgumentException("Invalid sort field: " + sortBy);
        }

        Sort.Direction direction = parseSortDirection(sortDir);
        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(direction, sortBy).and(Sort.by(Sort.Direction.DESC, "id")));

        Specification<Task> spec = buildUserTaskSpecification(owner.getId(), status, priority, search);
        Page<TaskResponse> taskPage = taskRepository.findAll(spec, pageable)
                .map(TaskResponse::from);

        return PageResponse.from(taskPage);
    }

    @Transactional(readOnly = true)
    public TaskResponse getTaskById(String userEmail, Long taskId) {
        User owner = getAuthenticatedUser(userEmail);
        return TaskResponse.from(findOwnedTask(taskId, owner.getId()));
    }

    @Transactional
    public TaskResponse updateTask(String userEmail, Long taskId, TaskRequest request) {
        User owner = getAuthenticatedUser(userEmail);
        Task task = findOwnedTask(taskId, owner.getId());

        task.setTitle(request.title());
        task.setDescription(request.description());
        if (request.status() != null) {
            task.setStatus(request.status());
        }
        if (request.priority() != null) {
            task.setPriority(request.priority());
        }
        task.setDueDate(request.dueDate());

        Task updated = taskRepository.save(task);
        return TaskResponse.from(updated);
    }

    @Transactional
    public TaskResponse updateTaskStatus(
            String userEmail,
            Long taskId,
            TaskStatusUpdateRequest request) {
        User owner = getAuthenticatedUser(userEmail);
        Task task = findOwnedTask(taskId, owner.getId());

        task.setStatus(request.status());
        Task updated = taskRepository.save(task);
        return TaskResponse.from(updated);
    }

    @Transactional
    public void deleteTask(String userEmail, Long taskId) {
        User owner = getAuthenticatedUser(userEmail);
        Task task = findOwnedTask(taskId, owner.getId());
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public TaskSummaryResponse getSummary(String userEmail) {
        User owner = getAuthenticatedUser(userEmail);
        Long userId = owner.getId();
        LocalDate today = LocalDate.now();
        Pageable summaryPageable = PageRequest.of(0, summaryLimit);

        long totalTasks = taskRepository.countByUserId(userId);
        long todoTasks = taskRepository.countByUserIdAndStatus(userId, TaskStatus.TODO);
        long inProgressTasks = taskRepository.countByUserIdAndStatus(userId, TaskStatus.IN_PROGRESS);
        long completedTasks = taskRepository.countByUserIdAndStatus(userId, TaskStatus.COMPLETED);
        long highPriorityTasks = taskRepository.countByUserIdAndPriority(userId, TaskPriority.HIGH);
        long overdueTasks = taskRepository.countByUserIdAndStatusNotAndDueDateBefore(
                userId, TaskStatus.COMPLETED, today);

        List<TaskResponse> upcomingDeadlines = taskRepository
                .findByUserIdAndStatusNotAndDueDateGreaterThanEqualOrderByDueDateAscIdAsc(
                        userId, TaskStatus.COMPLETED, today, summaryPageable)
                .stream()
                .map(TaskResponse::from)
                .toList();

        List<TaskResponse> recentTasks = taskRepository
                .findByUserIdOrderByCreatedAtDescIdDesc(userId, summaryPageable)
                .stream()
                .map(TaskResponse::from)
                .toList();

        return new TaskSummaryResponse(
                totalTasks,
                todoTasks,
                inProgressTasks,
                completedTasks,
                highPriorityTasks,
                overdueTasks,
                upcomingDeadlines,
                recentTasks
        );
    }

    private Sort.Direction parseSortDirection(String sortDir) {
        if ("asc".equalsIgnoreCase(sortDir)) {
            return Sort.Direction.ASC;
        }
        if ("desc".equalsIgnoreCase(sortDir)) {
            return Sort.Direction.DESC;
        }
        throw new IllegalArgumentException("Sort direction must be 'asc' or 'desc'");
    }

    private User getAuthenticatedUser(String email) {
        String normalizedEmail = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException(AUTH_REQUIRED_MESSAGE));
    }

    private Task findOwnedTask(Long taskId, Long userId) {
        // Return 404 whether the task does not exist or belongs to another user (prevents IDOR probing).
        return taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(TASK_NOT_FOUND_MESSAGE));
    }

    private Specification<Task> buildUserTaskSpecification(
            Long userId,
            TaskStatus status,
            TaskPriority priority,
            String search) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), userId));

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (search != null && !search.isBlank()) {
                String escaped = search.trim()
                        .toLowerCase(Locale.ROOT)
                        .replace("\\", "\\\\")
                        .replace("%", "\\%")
                        .replace("_", "\\_");
                predicates.add(cb.like(cb.lower(root.get("title")), "%" + escaped + "%", '\\'));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
