package com.zenone.taskflow.service;

import com.zenone.taskflow.dto.TaskRequest;
import com.zenone.taskflow.dto.TaskResponse;
import com.zenone.taskflow.dto.TaskStatusUpdateRequest;
import com.zenone.taskflow.entity.Task;
import com.zenone.taskflow.entity.TaskPriority;
import com.zenone.taskflow.entity.TaskStatus;
import com.zenone.taskflow.entity.User;
import com.zenone.taskflow.exception.ResourceNotFoundException;
import com.zenone.taskflow.repository.TaskRepository;
import com.zenone.taskflow.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private UserRepository userRepository;

    private TaskService taskService;
    private User owner;

    @BeforeEach
    void setUp() {
        taskService = new TaskService(taskRepository, userRepository, 100, 5);
        owner = new User();
        ReflectionTestUtils.setField(owner, "id", 10L);
        owner.setEmail("owner@example.com");
    }

    @Test
    void createTaskUsesDefaultsAndAuthenticatedOwner() {
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));
        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TaskResponse response = taskService.createTask(
                "OWNER@example.com",
                new TaskRequest("Prepare demo", null, null, null, LocalDate.of(2026, 12, 30)));

        assertEquals("Prepare demo", response.title());
        assertEquals(TaskStatus.TODO, response.status());
        assertEquals(TaskPriority.MEDIUM, response.priority());
    }

    @Test
    void getTaskByIdRejectsUnownedOrMissingTask() {
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));
        when(taskRepository.findByIdAndUserId(99L, 10L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () ->
                taskService.getTaskById("owner@example.com", 99L));
    }

    @Test
    void updateTaskPreservesExistingStatusAndPriorityWhenOmitted() {
        Task existing = new Task();
        existing.setTitle("Old title");
        existing.setStatus(TaskStatus.IN_PROGRESS);
        existing.setPriority(TaskPriority.HIGH);
        existing.setUser(owner);

        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));
        when(taskRepository.findByIdAndUserId(5L, 10L)).thenReturn(Optional.of(existing));
        when(taskRepository.save(existing)).thenReturn(existing);

        TaskResponse updated = taskService.updateTask(
                "owner@example.com",
                5L,
                new TaskRequest("New title", "Updated desc", null, null, null));

        assertEquals("New title", updated.title());
        assertEquals("Updated desc", updated.description());
        assertEquals(TaskStatus.IN_PROGRESS, updated.status());
        assertEquals(TaskPriority.HIGH, updated.priority());
    }

    @Test
    void updateTaskStatusUpdatesOnlyStatus() {
        Task existing = new Task();
        existing.setTitle("Ship feature");
        existing.setStatus(TaskStatus.TODO);
        existing.setPriority(TaskPriority.LOW);
        existing.setUser(owner);

        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));
        when(taskRepository.findByIdAndUserId(7L, 10L)).thenReturn(Optional.of(existing));
        when(taskRepository.save(existing)).thenReturn(existing);

        TaskResponse response = taskService.updateTaskStatus(
                "owner@example.com",
                7L,
                new TaskStatusUpdateRequest(TaskStatus.COMPLETED));

        assertEquals(TaskStatus.COMPLETED, response.status());
        assertEquals(TaskPriority.LOW, response.priority());
    }

    @Test
    void deleteTaskRemovesOwnedTask() {
        Task existing = new Task();
        existing.setUser(owner);

        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));
        when(taskRepository.findByIdAndUserId(8L, 10L)).thenReturn(Optional.of(existing));

        taskService.deleteTask("owner@example.com", 8L);

        verify(taskRepository).delete(existing);
    }

    @Test
    void getTasksRejectsInvalidPaginationAndSortArguments() {
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));

        assertThrows(IllegalArgumentException.class, () ->
                taskService.getTasks("owner@example.com", null, null, null, -1, 10, "createdAt", "desc"));
        assertThrows(IllegalArgumentException.class, () ->
                taskService.getTasks("owner@example.com", null, null, null, 0, 0, "createdAt", "desc"));
        assertThrows(IllegalArgumentException.class, () ->
                taskService.getTasks("owner@example.com", null, null, null, 0, 10, "id;drop", "desc"));
        assertThrows(IllegalArgumentException.class, () ->
                taskService.getTasks("owner@example.com", null, null, null, 0, 10, "createdAt", "sideways"));
    }
}
