import { Draggable } from '@hello-pangea/dnd';

function isOverdue(task) {
  return task.due_date && task.status !== 'done' && new Date(task.due_date) < new Date();
}

export default function TaskCard({ task, index, dragDisabled, onOpen }) {
  return (
    <Draggable draggableId={String(task.id)} index={index} isDragDisabled={dragDisabled}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`task ${snapshot.isDragging ? 'dragging' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => onOpen(task)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onOpen(task);
          }}
        >
          <div className="task-title">{task.title}</div>
          <div className="task-meta">
            <span className={`pri ${task.priority}`}>{task.priority}</span>
            {task.assignee_name ? (
              <span className="muted" style={{ fontSize: '0.75rem' }}>{task.assignee_name}</span>
            ) : (
              <span className="muted" style={{ fontSize: '0.75rem' }}>Unassigned</span>
            )}
            {isOverdue(task) && <span className="overdue">Overdue</span>}
          </div>
        </div>
      )}
    </Draggable>
  );
}
