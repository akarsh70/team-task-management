import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useProject } from '../hooks/useProjects.js';
import { useTasks, useCreateTask, useMoveTask } from '../hooks/useTasks.js';
import { useMembers } from '../hooks/useMembers.js';
import Board from '../components/Board.jsx';
import MembersPanel from '../components/MembersPanel.jsx';
import TaskDetailModal from '../components/TaskDetailModal.jsx';
import { Loading, ErrorState } from '../components/States.jsx';
import { apiErrorMessage } from '../api/client.js';

export default function ProjectBoardPage() {
  const { projectId } = useParams();
  const project = useProject(projectId);
  const membersQuery = useMembers(projectId);

  // Filters (applied server-side). Reordering is disabled while filtering to
  // keep drag positions unambiguous.
  const [filters, setFilters] = useState({});
  const isFiltered = Object.values(filters).some((v) => v);

  const tasksQuery = useTasks(projectId, filters);
  const createTask = useCreateTask(projectId);
  const moveTask = useMoveTask(projectId, filters);

  const [newTitle, setNewTitle] = useState('');
  const [openTask, setOpenTask] = useState(null);
  const [error, setError] = useState(null);

  const role = project.data?.role;
  const members = membersQuery.data;

  const setFilter = (key, value) =>
    setFilters((f) => ({ ...f, [key]: value || undefined }));

  const onCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setError(null);
    try {
      await createTask.mutateAsync({ title: newTitle.trim() });
      setNewTitle('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create task'));
    }
  };

  // Keep the currently open task in sync with fresh data.
  const openTaskLive = useMemo(() => {
    if (!openTask || !tasksQuery.data) return openTask;
    return tasksQuery.data.data.find((t) => t.id === openTask.id) || openTask;
  }, [openTask, tasksQuery.data]);

  if (project.isLoading) return <Loading />;
  if (project.isError) return <ErrorState error={project.error} onRetry={project.refetch} />;

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ marginBottom: 0 }}>
            {project.data.name} <span className="badge">{role}</span>
          </h1>
          <p className="muted">{project.data.description}</p>
        </div>
        <Link to={`/projects/${projectId}/dashboard`}>View dashboard →</Link>
      </div>

      {/* Create task */}
      <form onSubmit={onCreate} className="row" style={{ margin: '1rem 0' }}>
        <input value={newTitle} placeholder="Add a task to To Do…"
          onChange={(e) => setNewTitle(e.target.value)} />
        <button type="submit" disabled={createTask.isPending} style={{ flex: '0 0 auto' }}>
          Add task
        </button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      {/* Filters */}
      <div className="filters">
        <input placeholder="Search…" onChange={(e) => setFilter('search', e.target.value)} />
        <select onChange={(e) => setFilter('priority', e.target.value)} defaultValue="">
          <option value="">All priorities</option>
          {['low', 'medium', 'high', 'urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select onChange={(e) => setFilter('assigneeId', e.target.value)} defaultValue="">
          <option value="">All assignees</option>
          <option value="none">Unassigned</option>
          {members?.map((m) => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
        </select>
        {isFiltered && <span className="muted">Reordering disabled while filtering</span>}
      </div>

      {tasksQuery.isLoading && <Loading label="Loading board…" />}
      {tasksQuery.isError && <ErrorState error={tasksQuery.error} onRetry={tasksQuery.refetch} />}
      {tasksQuery.data && (
        <Board
          tasks={tasksQuery.data.data}
          dragDisabled={isFiltered}
          onMove={(m) => moveTask.mutate(m)}
          onOpenTask={setOpenTask}
        />
      )}

      <div style={{ marginTop: '1.5rem', maxWidth: 520 }}>
        <MembersPanel projectId={projectId} role={role} ownerId={project.data.owner_id} />
      </div>

      {openTaskLive && (
        <TaskDetailModal
          projectId={projectId}
          task={openTaskLive}
          members={members}
          role={role}
          onClose={() => setOpenTask(null)}
        />
      )}
    </div>
  );
}
