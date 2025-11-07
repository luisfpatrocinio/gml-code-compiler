import React from 'react';
import type { GmlFile } from '../types';
import { TrashIcon } from './Icons';

interface FileCardProps {
  fileData: GmlFile;
  onUpdate: (id: string, field: 'objectName' | 'event', value: string) => void;
  onRemove: (id: string) => void;
}

const FileCard: React.FC<FileCardProps> = ({ fileData, onUpdate, onRemove }) => {
  return (
    <div className="bg-indigo-dark border border-violet rounded-lg p-4 transition-all hover:border-mauve">
      <div className="flex justify-between items-start">
        <p className="text-sm font-mono text-ivory/70 break-all">{fileData.file.name}</p>
        <button onClick={() => onRemove(fileData.id)} className="text-violet hover:text-mauve transition-colors p-1 -mt-1 -mr-1">
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor={`objectName-${fileData.id}`} className="block text-sm font-medium text-ivory/90 mb-1">
            Object Name
          </label>
          <input
            type="text"
            id={`objectName-${fileData.id}`}
            value={fileData.objectName}
            onChange={(e) => onUpdate(fileData.id, 'objectName', e.target.value)}
            placeholder="e.g., obj_Player"
            className="w-full bg-navy-dark border border-violet rounded-md px-3 py-2 text-sm text-ivory focus:ring-2 focus:ring-mauve focus:border-mauve transition"
          />
        </div>
        <div>
          <label htmlFor={`event-${fileData.id}`} className="block text-sm font-medium text-ivory/90 mb-1">
            Event
          </label>
          <input
            type="text"
            id={`event-${fileData.id}`}
            value={fileData.event}
            onChange={(e) => onUpdate(fileData.id, 'event', e.target.value)}
            placeholder="e.g., Step Event"
            className="w-full bg-navy-dark border border-violet rounded-md px-3 py-2 text-sm text-ivory focus:ring-2 focus:ring-mauve focus:border-mauve transition"
          />
        </div>
      </div>
      {fileData.status === 'reading' && <p className="text-xs text-sand mt-2">Reading file...</p>}
      {fileData.status === 'error' && <p className="text-xs text-mauve mt-2">Error reading file.</p>}
    </div>
  );
};

export default FileCard;