package com.zenone.taskflow;

import com.zenone.taskflow.repository.TaskRepository;
import com.zenone.taskflow.repository.UserRepository;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class TaskApiIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    private String aliceToken;
    private String bobToken;

    @BeforeEach
    void setUp() throws Exception {
        taskRepository.deleteAll();
        userRepository.deleteAll();
        aliceToken = registerAndLogin("Alice", "alice@example.com");
        bobToken = registerAndLogin("Bob", "bob@example.com");
    }

    @Test
    void taskEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication required"));

        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Unauthorized task"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/tasks/summary"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createTaskAppliesDefaultsAndTrimsFields() throws Exception {
        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"  Write API docs  ","description":"   "}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.title").value("Write API docs"))
                .andExpect(jsonPath("$.description").value(nullValue()))
                .andExpect(jsonPath("$.status").value("TODO"))
                .andExpect(jsonPath("$.priority").value("MEDIUM"))
                .andExpect(jsonPath("$.createdAt").exists())
                .andExpect(jsonPath("$.updatedAt").exists())
                .andExpect(jsonPath("$.user").doesNotExist());
    }

    @Test
    void createTaskValidatesInputAndRejectsMalformedEnums() throws Exception {
        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"   ","description":"%s"}
                                """.formatted("x".repeat(2001))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.messages.title").exists())
                .andExpect(jsonPath("$.messages.description").exists());

        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Bad enum","priority":"CRITICAL"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid request body"));
    }

    @Test
    void userCanGetUpdatePatchStatusAndDeleteOwnTask() throws Exception {
        LocalDate dueDate = LocalDate.now().plusDays(3);
        long taskId = createTask(aliceToken, """
                {"title":"Initial task","description":"Details","priority":"HIGH","dueDate":"%s"}
                """.formatted(dueDate));

        mockMvc.perform(get("/api/tasks/{id}", taskId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(taskId))
                .andExpect(jsonPath("$.title").value("Initial task"))
                .andExpect(jsonPath("$.priority").value("HIGH"))
                .andExpect(jsonPath("$.status").value("TODO"))
                .andExpect(jsonPath("$.dueDate").value(dueDate.toString()));

        LocalDate updatedDue = LocalDate.now().plusDays(7);
        mockMvc.perform(put("/api/tasks/{id}", taskId)
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Updated task","description":"New details","status":"IN_PROGRESS","priority":"LOW","dueDate":"%s"}
                                """.formatted(updatedDue)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated task"))
                .andExpect(jsonPath("$.description").value("New details"))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.priority").value("LOW"))
                .andExpect(jsonPath("$.dueDate").value(updatedDue.toString()));

        mockMvc.perform(patch("/api/tasks/{id}/status", taskId)
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"COMPLETED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(patch("/api/tasks/{id}/status", taskId)
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.messages.status").exists());

        mockMvc.perform(delete("/api/tasks/{id}", taskId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/tasks/{id}", taskId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Task not found"));
    }

    @Test
    void usersCannotAccessModifyOrDeleteAnotherUsersTasks() throws Exception {
        long aliceTaskId = createTask(aliceToken, """
                {"title":"Alice private task","priority":"HIGH"}
                """);

        // Bob cannot list Alice's task
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content", hasSize(0)));

        // Bob receives 404 on every direct ID operation
        mockMvc.perform(get("/api/tasks/{id}", aliceTaskId)
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/tasks/{id}", aliceTaskId)
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Hijacked"}
                                """))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/tasks/{id}/status", aliceTaskId)
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"COMPLETED"}
                                """))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/tasks/{id}", aliceTaskId)
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isNotFound());

        // Verify Alice's task remains intact
        mockMvc.perform(get("/api/tasks/{id}", aliceTaskId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Alice private task"))
                .andExpect(jsonPath("$.status").value("TODO"));
    }

    @Test
    void supportsFilteringSearchingEscapingPaginationAndSorting() throws Exception {
        createTask(aliceToken, """
                {"title":"Alpha task","status":"TODO","priority":"HIGH","dueDate":"%s"}
                """.formatted(LocalDate.now().plusDays(5)));
        createTask(aliceToken, """
                {"title":"Beta 100%% ready","status":"IN_PROGRESS","priority":"MEDIUM","dueDate":"%s"}
                """.formatted(LocalDate.now().plusDays(1)));
        createTask(aliceToken, """
                {"title":"Gamma done","status":"COMPLETED","priority":"HIGH","dueDate":"%s"}
                """.formatted(LocalDate.now().plusDays(2)));
        createTask(aliceToken, """
                {"title":"Delta notes","status":"TODO","priority":"LOW","dueDate":"%s"}
                """.formatted(LocalDate.now().plusDays(3)));

        // Filter by status and priority
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .param("status", "TODO")
                        .param("priority", "HIGH"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Alpha task"));

        // Case-insensitive search with literal '%' wildcard escaped properly
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .param("search", "100%"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Beta 100% ready"));

        // Search '%' alone must not match all tasks
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .param("search", "%"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        // Pagination and sorting by dueDate ascending
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .param("page", "0")
                        .param("size", "2")
                        .param("sortBy", "dueDate")
                        .param("sortDir", "asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(4))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.first").value(true))
                .andExpect(jsonPath("$.last").value(false))
                .andExpect(jsonPath("$.content[0].title").value("Beta 100% ready"))
                .andExpect(jsonPath("$.content[1].title").value("Gamma done"));

        // Invalid sort field and page size rejected cleanly
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .param("sortBy", "password"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid sort field: password"));

        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + aliceToken)
                        .param("size", "500"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void summaryReturnsUserScopedMetricsUpcomingDeadlinesAndRecentTasks() throws Exception {
        LocalDate yesterday = LocalDate.now().minusDays(1);
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        LocalDate nextWeek = LocalDate.now().plusDays(7);

        createTask(aliceToken, """
                {"title":"Overdue task","status":"TODO","priority":"HIGH","dueDate":"%s"}
                """.formatted(yesterday));
        createTask(aliceToken, """
                {"title":"Active urgent","status":"IN_PROGRESS","priority":"HIGH","dueDate":"%s"}
                """.formatted(tomorrow));
        createTask(aliceToken, """
                {"title":"Upcoming later","status":"TODO","priority":"LOW","dueDate":"%s"}
                """.formatted(nextWeek));
        createTask(aliceToken, """
                {"title":"Already finished","status":"COMPLETED","priority":"MEDIUM","dueDate":"%s"}
                """.formatted(tomorrow));
        createTask(bobToken, """
                {"title":"Bob task","status":"TODO","priority":"HIGH","dueDate":"%s"}
                """.formatted(tomorrow));

        mockMvc.perform(get("/api/tasks/summary")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTasks").value(4))
                .andExpect(jsonPath("$.todoTasks").value(2))
                .andExpect(jsonPath("$.inProgressTasks").value(1))
                .andExpect(jsonPath("$.completedTasks").value(1))
                .andExpect(jsonPath("$.highPriorityTasks").value(2))
                .andExpect(jsonPath("$.overdueTasks").value(1))
                .andExpect(jsonPath("$.upcomingDeadlines", hasSize(2)))
                .andExpect(jsonPath("$.upcomingDeadlines[0].title").value("Active urgent"))
                .andExpect(jsonPath("$.upcomingDeadlines[1].title").value("Upcoming later"))
                .andExpect(jsonPath("$.recentTasks", hasSize(4)))
                .andExpect(jsonPath("$.recentTasks[0].title", is("Already finished")));
    }

    private String registerAndLogin(String name, String email) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"%s","email":"%s","password":"password123"}
                                """.formatted(name, email)))
                .andExpect(status().isCreated());

        String response = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password123"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Matcher matcher = Pattern.compile("\"token\":\"([^\"]+)\"").matcher(response);
        Assertions.assertTrue(matcher.find(), "Expected JWT token");
        return matcher.group(1);
    }

    private long createTask(String token, String jsonBody) throws Exception {
        String response = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonBody))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        Matcher matcher = Pattern.compile("\"id\":(\\d+)").matcher(response);
        Assertions.assertTrue(matcher.find(), "Expected task id");
        return Long.parseLong(matcher.group(1));
    }
}
