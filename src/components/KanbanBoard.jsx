import React, { useState, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  rectIntersection,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  User,
  Calendar,
  MessageSquare,
  Paperclip,
  GripVertical,
  Plus,
} from 'lucide-react';

const STATUS_CONFIG = {
  TODO: { label: 'To Do', color: '#6b7280', bg: 'bg-gray-50', border: 'border-gray-200', dot: 'bg-gray-400' },
  IN_PROGRESS: { label: 'In Progress', color: '#3b82f6', bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-500' },
  REVIEW: { label: 'Review', color: '#f59e0b', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500' },
  DONE: { label: 'Done', color: '#10b981', bg: 'bg-green-50', border: 'border-green-200', dot: 'bg-green-500' },
};

const PRIORITY_CONFIG = {
  LOW: { label: 'Low', color: '#6b7280' },
  MEDIUM: { label: 'Medium', color: '#3b82f6' },
  HIGH: { label: 'High', color: '#f59e0b' },
  URGENT: { label: 'Urgent', color: '#ef4444' },
};

const STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];

// ─── Kanban Card ───
const KanbanCard = ({ task, onClick, isOverlay }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'task', task } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const priority = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM;
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`bg-white rounded-lg border border-gray-200 p-3 cursor-pointer hover:shadow-md transition-all group ${
        isOverlay ? 'shadow-xl rotate-2' : ''
      }`}
      onClick={() => onClick?.(task)}
    >
      {/* Priority indicator */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: priority.color }} />
          <span className="text-xs font-medium" style={{ color: priority.color }}>{priority.label}</span>
        </div>
        <button
          {...listeners}
          className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-100 text-gray-400 cursor-grab active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical size={12} />
        </button>
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium text-gray-800 mb-1 line-clamp-2">{task.title}</h4>

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-gray-400 mb-2 line-clamp-2">{task.description}</p>
      )}

      {/* Meta */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
        <div className="flex items-center gap-2">
          {/* Assignee avatar */}
          {task.assignee ? (
            <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center" title={task.assignee.fullName}>
              <span className="text-[10px] font-medium text-purple-600">
                {task.assignee.fullName?.charAt(0)?.toUpperCase() || '?'}
              </span>
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center">
              <User size={10} className="text-gray-400" />
            </div>
          )}

          {/* Due date */}
          {task.dueDate && (
            <span className={`text-[10px] flex items-center gap-0.5 ${isOverdue ? 'text-red-500' : 'text-gray-400'}`}>
              <Calendar size={10} />
              {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>

        {/* Indicators */}
        <div className="flex items-center gap-1.5">
          {task._count?.comments > 0 && (
            <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
              <MessageSquare size={10} /> {task._count.comments}
            </span>
          )}
          {task._count?.attachments > 0 && (
            <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
              <Paperclip size={10} /> {task._count.attachments}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Kanban Column ───
const KanbanColumn = ({ status, tasks, onTaskClick, isOver }) => {
  const config = STATUS_CONFIG[status];

  return (
    <div
      className={`flex flex-col rounded-xl min-h-[400px] transition-colors ${
        isOver ? 'bg-purple-50 ring-2 ring-purple-200' : config.bg
      }`}
    >
      {/* Column Header */}
      <div className="px-3 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${config.dot}`} />
          <h3 className="text-sm font-semibold text-gray-700">{config.label}</h3>
          <span className="text-xs text-gray-400 bg-white px-1.5 py-0.5 rounded-full">{tasks.length}</span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 px-2 pb-2 space-y-2 overflow-y-auto">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard key={task.id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="text-center py-8">
            <p className="text-xs text-gray-400">No tasks</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main Kanban Board ───
const KanbanBoard = ({ tasks = [], onTaskMove, onTaskClick, onAddTask }) => {
  const [activeTask, setActiveTask] = useState(null);
  const [overColumn, setOverColumn] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Group tasks by status
  const columns = useMemo(() => {
    const grouped = {};
    STATUSES.forEach((status) => {
      grouped[status] = tasks.filter((t) => t.status === status);
    });
    return grouped;
  }, [tasks]);

  const handleDragStart = (event) => {
    const { active } = event;
    const task = tasks.find((t) => t.id === active.id);
    setActiveTask(task || null);
  };

  const handleDragOver = (event) => {
    const { over } = event;
    if (over) {
      const overId = over.id;
      // Check if over a column (status string) or a task
      if (STATUSES.includes(overId)) {
        setOverColumn(overId);
      } else {
        // Over a task — find its column
        const overTask = tasks.find((t) => t.id === overId);
        setOverColumn(overTask?.status || null);
      }
    } else {
      setOverColumn(null);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveTask(null);
    setOverColumn(null);

    if (!over) return;

    const activeId = active.id;
    let newStatus = over.id;

    // If dropped on a task, get that task's status
    if (!STATUSES.includes(over.id)) {
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask) {
        newStatus = overTask.status;
      }
    }

    const activeTaskObj = tasks.find((t) => t.id === activeId);
    if (activeTaskObj && activeTaskObj.status !== newStatus) {
      onTaskMove?.(activeId, newStatus);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-4 gap-4 h-full">
        {STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={columns[status] || []}
            onTaskClick={onTaskClick}
            isOver={overColumn === status}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask && <KanbanCard task={activeTask} isOverlay />}
      </DragOverlay>
    </DndContext>
  );
};

export default KanbanBoard;
