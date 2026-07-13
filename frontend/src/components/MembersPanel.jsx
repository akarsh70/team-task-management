import { useState } from 'react';
import { useMembers, useInviteMember, useUpdateMemberRole, useRemoveMember } from '../hooks/useMembers.js';
import { can } from '../auth/permissions.js';
import { apiErrorMessage } from '../api/client.js';
import { Loading, ErrorState } from './States.jsx';

const ROLES = ['admin', 'manager', 'member'];

export default function MembersPanel({ projectId, role, ownerId }) {
  const { data: members, isLoading, isError, error, refetch } = useMembers(projectId);
  const invite = useInviteMember(projectId);
  const updateRole = useUpdateMemberRole(projectId);
  const removeMember = useRemoveMember(projectId);

  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [formError, setFormError] = useState(null);

  const canInvite = can(role, 'member.invite');
  const canManageRoles = can(role, 'member.update_role');

  const onInvite = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      await invite.mutateAsync({ email, role: inviteRole });
      setEmail('');
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not invite'));
    }
  };

  return (
    <div className="card" style={{ padding: '1rem' }}>
      <h3>Members</h3>
      {isLoading && <Loading label="Loading members…" />}
      {isError && <ErrorState error={error} onRetry={refetch} />}

      {members?.map((m) => (
        <div className="row" key={m.user_id} style={{ alignItems: 'center', marginBottom: '0.4rem' }}>
          <div>
            <strong>{m.name}</strong> <span className="muted">{m.email}</span>
          </div>
          {canManageRoles && m.user_id !== ownerId ? (
            <select
              value={m.role}
              style={{ flex: '0 0 auto', width: 'auto' }}
              onChange={(e) => updateRole.mutate({ userId: m.user_id, role: e.target.value })}
            >
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          ) : (
            <span className="badge" style={{ flex: '0 0 auto' }}>{m.role}</span>
          )}
          {canManageRoles && m.user_id !== ownerId && (
            <button className="link" style={{ flex: '0 0 auto' }} onClick={() => removeMember.mutate(m.user_id)}>
              Remove
            </button>
          )}
        </div>
      ))}

      {canInvite && (
        <form onSubmit={onInvite} style={{ marginTop: '1rem' }}>
          <div className="row">
            <input type="email" placeholder="Invite by email" required value={email}
              onChange={(e) => setEmail(e.target.value)} />
            <select value={inviteRole} style={{ flex: '0 0 auto', width: 'auto' }}
              onChange={(e) => setInviteRole(e.target.value)}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <button type="submit" disabled={invite.isPending} style={{ flex: '0 0 auto' }}>Invite</button>
          </div>
          {formError && <p className="error" role="alert">{formError}</p>}
        </form>
      )}
    </div>
  );
}
