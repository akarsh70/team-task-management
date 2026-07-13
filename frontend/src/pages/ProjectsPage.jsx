import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjects, useCreateProject } from '../hooks/useProjects.js';
import { Loading, ErrorState, Empty } from '../components/States.jsx';
import { apiErrorMessage } from '../api/client.js';

export default function ProjectsPage() {
  const { data, isLoading, isError, error, refetch } = useProjects();
  const createProject = useCreateProject();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState(null);

  const onCreate = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      await createProject.mutateAsync({ name, description: description || null });
      setName('');
      setDescription('');
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not create project'));
    }
  };

  return (
    <div>
      <h1>Projects</h1>

      <form className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }} onSubmit={onCreate}>
        <h3>New project</h3>
        <div className="row">
          <div>
            <label htmlFor="pname">Name</label>
            <input id="pname" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="pdesc">Description</label>
            <input id="pdesc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        {formError && <p className="error" role="alert">{formError}</p>}
        <button type="submit" disabled={createProject.isPending} style={{ marginTop: '0.75rem' }}>
          {createProject.isPending ? 'Creating…' : 'Create project'}
        </button>
      </form>

      {isLoading && <Loading />}
      {isError && <ErrorState error={error} onRetry={refetch} />}
      {data && data.data.length === 0 && <Empty>No projects yet. Create your first one above.</Empty>}

      {data && data.data.length > 0 && (
        <div className="grid">
          {data.data.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} className="card project-card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>{p.name}</h3>
                <span className="badge">{p.role}</span>
              </div>
              <p className="muted" style={{ minHeight: '1.2em' }}>{p.description || '—'}</p>
              <span className="muted">{p.task_count} task{p.task_count === 1 ? '' : 's'}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
