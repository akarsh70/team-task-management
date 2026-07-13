import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentsApi, activityApi, dashboardApi } from '../api/endpoints.js';

export function useComments(projectId, taskId) {
  return useQuery({
    queryKey: ['comments', projectId, taskId],
    queryFn: () => commentsApi.list(projectId, taskId),
    enabled: !!projectId && !!taskId,
  });
}

export function useAddComment(projectId, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => commentsApi.create(projectId, taskId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', projectId, taskId] });
      qc.invalidateQueries({ queryKey: ['activity', projectId] });
    },
  });
}

export function useActivity(projectId) {
  return useQuery({
    queryKey: ['activity', projectId],
    queryFn: () => activityApi.list(projectId),
    enabled: !!projectId,
  });
}

export function useDashboard(projectId) {
  return useQuery({
    queryKey: ['dashboard', projectId],
    queryFn: () => dashboardApi.get(projectId),
    enabled: !!projectId,
  });
}
