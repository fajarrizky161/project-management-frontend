import React from 'react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

const WorkflowDesigner = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Workflow Designer</h1>
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-3 bg-gray-100 p-4 rounded-lg">
          <h2 className="font-semibold mb-2">Components</h2>
          <div className="space-y-2">
            <div className="p-2 bg-white border rounded cursor-move">Text Input</div>
            <div className="p-2 bg-white border rounded cursor-move">Textarea</div>
            <div className="p-2 bg-white border rounded cursor-move">Dropdown</div>
            <div className="p-2 bg-white border rounded cursor-move">Approval</div>
          </div>
        </div>
        <div className="col-span-9 bg-white border-2 border-dashed border-gray-300 min-h-[500px] p-4 rounded-lg">
          <p className="text-gray-400 text-center mt-20">Drag components here to build your workflow</p>
        </div>
      </div>
    </div>
  );
};

export default WorkflowDesigner;
