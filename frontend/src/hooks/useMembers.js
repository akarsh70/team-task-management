import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { membersApi } from '../api/endpoints.js';

export function useMembers(projectId) {
  return useQuery({
    queryKey: ['members', projectId],
    queryFn: () => membersApi.list(projectId),
    enabled: !!projectId,
  });
}

export function useInviteMember(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => membersApi.invite(projectId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members', projectId] }),
  });
}

export function useUpdateMemberRole(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }) => membersApi.updateRole(projectId, userId, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members', projectId] }),
  });
}

export function useRemoveMember(projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) => membersApi.remove(projectId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members', projectId] }),
  });
}
