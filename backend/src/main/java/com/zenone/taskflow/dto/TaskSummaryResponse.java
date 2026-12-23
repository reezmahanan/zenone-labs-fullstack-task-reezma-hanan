package com.zenone.taskflow.dto;

import java.util.List;

public record TaskSummaryResponse(
        long totalTasks,
        long todoTasks,
        long inProgressTasks,
        long completedTasks,
        long highPriorityTasks,
        long overdueTasks,
        List<TaskResponse> upcomingDeadlines,
        List<TaskResponse> recentTasks
) {
}
