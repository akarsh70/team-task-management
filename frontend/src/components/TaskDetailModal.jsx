import { useState } from 'react';
import { useComments, useAddComment, useActivity } from '../hooks/useTaskDetail.js';
import { useUpdateTask, useAssignTask, useDeleteTask } from '../hooks/useTasks.js';
import { can } from '../auth/permissions.js';
import { apiErrorMessage } from '../api/client.js';
import { Loading, ErrorState } from './States.jsx';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

function toDateInput(value) {
  if (!value) return '';
  const d = new Date(value);
  // Format for <input type="datetime-local">
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TaskDetailModal({ projectId, task, members, role, onClose }) {
  const [form, setForm] = useState({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    dueDate: toDateInput(task.due_date),
  });
  const [error, setError] = useState(null);
  const [comment, setComment] = useState('');

  const updateTask = useUpdateTask(projectId);
  const assignTask = useAssignTask(projectId);
  const deleteTask = useDeleteTask(projectId);
  const comments = useComments(projectId, task.id);
  const addComment = useAddComment(projectId, task.id);
  const activity = useActivity(projectId);

  const canAssign = can(role, 'task.assign');
  const canDelete = can(role, 'task.delete');

  const saveFields = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await updateTask.mutateAsync({
        taskId: task.id,
        data: {
          title: form.title,
          description: form.description || null,
          priority: form.priority,
          dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        },
      });
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save task'));
    }
  };

  const onAssign = async (assigneeId) => {
    setError(null);
    try {
      await assignTask.mutateAsync({ taskId: task.id, assigneeId: assigneeId || null });
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not reassign'));
    }
  };

  const onDelete = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await deleteTask.mutateAsync(task.id);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete'));
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await addComment.mutateAsync(comment.trim());
      setComment('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add comment'));
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Task detail" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Task</h2>
          <button className="secondary" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        {/* Edit fields */}
        <form onSubmit={saveFields}>
          <label htmlFor="t-title">Title</label>
          <input id="t-title" required value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} />

          <label htmlFor="t-desc">Description</label>
          <textarea id="t-desc" rows={3} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />

          <div className="row">
            <div>
              <label htmlFor="t-pri">Priority</label>
              <select id="t-pri" value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="t-due">Due date</label>
              <input id="t-due" type="datetime-local" value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>

          <div className="row" style={{ marginTop: '0.75rem' }}>
            <button type="submit" disabled={updateTask.isPending}>
              {updateTask.isPending ? 'Saving…' : 'Save changes'}
            </button>
            {canDelete && (
              <button type="button" className="danger" onClick={onDelete} style={{ flex: '0 0 auto' }}>
                Delete
              </button>
            )}
          </div>
        </form>

        {/* Assignee */}
        <div style={{ marginTop: '1rem' }}>
          <label htmlFor="t-assignee">Assignee</label>
          <select
            id="t-assignee"
            value={task.assignee_id || ''}
            disabled={!canAssign}
            onChange={(e) => onAssign(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Unassigned</option>
            {members?.map((m) => (
              <option key={m.user_id} value={m.user_id}>{m.name}</option>
            ))}
          </select>
          {!canAssign && <p className="muted" style={{ fontSize: '0.8rem' }}>Only managers/admins can reassign.</p>}
        </div>

        {/* Comments */}
        <h3 style={{ marginTop: '1.5rem' }}>Comments</h3>
        <form onSubmit={submitComment} className="row" style={{ marginBottom: '0.5rem' }}>
          <input value={comment} placeholder="Add a comment…"
            onChange={(e) => setComment(e.target.value)} />
          <button type="submit" disabled={addComment.isPending} style={{ flex: '0 0 auto' }}>Post</button>
        </form>
        {comments.isLoading && <Loading label="Loading comments…" />}
        {comments.isError && <ErrorState error={comments.error} onRetry={comments.refetch} />}
        {comments.data && comments.data.data.length === 0 && <p className="muted">No comments yet.</p>}
        {comments.data?.data.map((c) => (
          <div className="comment" key={c.id}>
            <div className="who">{c.user_name}</div>
            <div>{c.body}</div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>{new Date(c.created_at).toLocaleString()}</div>
          </div>
        ))}

        {/* Activity view (project-level) */}
        <h3 style={{ marginTop: '1.5rem' }}>Activity</h3>
        {activity.isLoading && <Loading label="Loading activity…" />}
        {activity.data?.data.slice(0, 10).map((a) => (
          <div className="activity-item" key={a.id}>
            <strong>{a.actor_name || 'System'}</strong> — {a.action}
            <span> · {new Date(a.created_at).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
