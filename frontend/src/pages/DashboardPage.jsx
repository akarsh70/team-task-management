import { Link, useParams } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { useDashboard } from '../hooks/useTaskDetail.js';
import { Loading, ErrorState, Empty } from '../components/States.jsx';

const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done' };

export default function DashboardPage() {
  const { projectId } = useParams();
  const { data, isLoading, isError, error, refetch } = useDashboard(projectId);

  if (isLoading) return <Loading />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <Empty>No stats available.</Empty>;

  const statusData = data.byStatus.map((s) => ({
    name: STATUS_LABELS[s.status] || s.status,
    count: s.count,
  }));

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Dashboard</h1>
        <Link to={`/projects/${projectId}`}>← Back to board</Link>
      </div>

      <div className="stats">
        <div className="card stat"><div className="n">{data.totals.total}</div><div className="l">Total tasks</div></div>
        <div className="card stat"><div className="n">{data.totals.done}</div><div className="l">Done</div></div>
        <div className="card stat"><div className="n" style={{ color: data.totals.overdue ? 'var(--danger)' : undefined }}>{data.totals.overdue}</div><div className="l">Overdue</div></div>
      </div>

      <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <h3>Tasks by status</h3>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#0052cc" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card" style={{ padding: '1rem' }}>
        <h3>Tasks by assignee</h3>
        {data.byAssignee.length === 0 && <p className="muted">No tasks yet.</p>}
        {data.byAssignee.map((a) => (
          <div className="row" key={a.assigneeId ?? 'unassigned'} style={{ justifyContent: 'space-between' }}>
            <span>{a.assigneeName}</span>
            <strong>{a.count}</strong>
          </div>
        ))}
        <p className="muted" style={{ fontSize: '0.75rem', marginTop: '0.75rem' }}>
          {data.cached ? 'Served from cache' : 'Freshly computed'} · generated {new Date(data.generatedAt).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
