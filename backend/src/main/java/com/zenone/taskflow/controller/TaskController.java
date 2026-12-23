package com.zenone.taskflow.controller;

import com.zenone.taskflow.dto.PageResponse;
import com.zenone.taskflow.dto.TaskRequest;
import com.zenone.taskflow.dto.TaskResponse;
import com.zenone.taskflow.dto.TaskStatusUpdateRequest;
import com.zenone.taskflow.dto.TaskSummaryResponse;
import com.zenone.taskflow.entity.TaskPriority;
import com.zenone.taskflow.entity.TaskStatus;
import com.zenone.taskflow.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping
    public ResponseEntity<TaskResponse> createTask(
            @AuthenticationPrincipal UserDetails authenticatedUser,
            @Valid @RequestBody TaskRequest request) {
        TaskResponse response = taskService.createTask(requireUsername(authenticatedUser), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public PageResponse<TaskResponse> getTasks(
            @AuthenticationPrincipal UserDetails authenticatedUser,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        return taskService.getTasks(
                requireUsername(authenticatedUser),
                status,
                priority,
                search,
                page,
                size,
                sortBy,
                sortDir);
    }

    @GetMapping("/summary")
    public TaskSummaryResponse getSummary(
            @AuthenticationPrincipal UserDetails authenticatedUser) {
        return taskService.getSummary(requireUsername(authenticatedUser));
    }

    @GetMapping("/{id}")
    public TaskResponse getTaskById(
            @AuthenticationPrincipal UserDetails authenticatedUser,
            @PathVariable Long id) {
        return taskService.getTaskById(requireUsername(authenticatedUser), id);
    }

    @PutMapping("/{id}")
    public TaskResponse updateTask(
            @AuthenticationPrincipal UserDetails authenticatedUser,
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request) {
        return taskService.updateTask(requireUsername(authenticatedUser), id, request);
    }

    @PatchMapping("/{id}/status")
    public TaskResponse updateTaskStatus(
            @AuthenticationPrincipal UserDetails authenticatedUser,
            @PathVariable Long id,
            @Valid @RequestBody TaskStatusUpdateRequest request) {
        return taskService.updateTaskStatus(requireUsername(authenticatedUser), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(
            @AuthenticationPrincipal UserDetails authenticatedUser,
            @PathVariable Long id) {
        taskService.deleteTask(requireUsername(authenticatedUser), id);
        return ResponseEntity.noContent().build();
    }

    private String requireUsername(UserDetails authenticatedUser) {
        if (authenticatedUser == null) {
            throw new AuthenticationCredentialsNotFoundException("Authentication required");
        }
        return authenticatedUser.getUsername();
    }
}
