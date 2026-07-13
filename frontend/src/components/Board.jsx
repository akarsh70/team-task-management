import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import TaskCard from './TaskCard.jsx';

export const STATUSES = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
];

export default function Board({ tasks, dragDisabled, onMove, onOpenTask }) {
  // Group tasks into columns by status, preserving position order.
  const columns = Object.fromEntries(STATUSES.map((s) => [s.key, []]));
  for (const t of tasks) {
    if (columns[t.status]) columns[t.status].push(t);
  }
  for (const key of Object.keys(columns)) {
    columns[key].sort((a, b) => a.position - b.position);
  }

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    onMove({
      taskId: Number(draggableId),
      status: destination.droppableId,
      position: destination.index,
    });
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="board">
        {STATUSES.map((s) => (
          <div className="column" key={s.key}>
            <h3>
              {s.label} <span className="muted">({columns[s.key].length})</span>
            </h3>
            <Droppable droppableId={s.key}>
              {(provided) => (
                <div className="column-list" ref={provided.innerRef} {...provided.droppableProps}>
                  {columns[s.key].map((task, index) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      index={index}
                      dragDisabled={dragDisabled}
                      onOpen={onOpenTask}
                    />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
}
