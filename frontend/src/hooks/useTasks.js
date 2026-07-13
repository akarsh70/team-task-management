import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '../api/endpoints.js';

// Board fetches all tasks for a project ordered by position; columns are derived
// client-side. Filters (status/assignee/priority/search) are passed to the API.
export function useTasks(projectId, filters = {}) {
  return useQuery({
    queryKey: ['tasks', projectId, filters],
    queryFn: () => tasksApi.list(projectId, { limit: 100, sort: 'position', order: 'asc', ...filters }),
    enabled: !!projectId,
  });
}

export function useCreateTask(projectId, filters) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => tasksApi.create(projectId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', projectId] }),
  });
}

export function useUpdateTask(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, data }) => tasksApi.update(projectId, taskId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', projectId] }),
  });
}

export function useAssignTask(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, assigneeId }) => tasksApi.assign(projectId, taskId, assigneeId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', projectId] }),
  });
}

export function useDeleteTask(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId) => tasksApi.remove(projectId, taskId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', projectId] }),
  });
}

/**
 * Optimistic task move: the board updates immediately, then confirms against the
 * API. On error we roll back to the snapshot.
 */
export function useMoveTask(projectId, filters = {}) {
  const qc = useQueryClient();
  const key = ['tasks', projectId, filters];

  return useMutation({
    mutationFn: ({ taskId, status, position }) =>
      tasksApi.move(projectId, taskId, { status, position }),

    onMutate: async ({ taskId, status, position }) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData(key);

      qc.setQueryData(key, (old) => {
        if (!old) return old;
        const tasks = old.data.map((t) => ({ ...t }));
        const moving = tasks.find((t) => t.id === taskId);
        if (!moving) return old;

        const fromStatus = moving.status;
        const fromPos = moving.position;

        // Close the gap in the source column.
        for (const t of tasks) {
          if (t.status === fromStatus && t.position > fromPos) t.position -= 1;
        }
        // Open a slot in the destination column.
        for (const t of tasks) {
          if (t.status === status && t.position >= position && t.id !== taskId) t.position += 1;
        }
        moving.status = status;
        moving.position = position;

        return { ...old, data: tasks };
      });

      return { previous };
    },

    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(key, context.previous);
    },

    // Reconcile with the server's authoritative ordering.
    onSettled: () => qc.invalidateQueries({ queryKey: ['tasks', projectId] }),
  });
}
