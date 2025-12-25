
import React from 'react';
import { ProgramGroup } from '../types';

interface ProgramToggleProps {
  activeGroup: ProgramGroup;
  onChange: (group: ProgramGroup) => void;
}

const ProgramToggle: React.FC<ProgramToggleProps> = ({ activeGroup, onChange }) => {
  return (
    <div className="flex bg-slate-100 p-1 rounded-xl w-fit border border-slate-200 shadow-sm">
      <button
        onClick={() => onChange('all')}
        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
          activeGroup === 'all' 
            ? 'bg-slate-900 text-white shadow-md' 
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        TOUT (630)
      </button>
      <button
        onClick={() => onChange('regulier')}
        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
          activeGroup === 'regulier' 
            ? 'bg-white text-slate-900 shadow-sm' 
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        Régulier
      </button>
      <button
        onClick={() => onChange('subvention')}
        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
          activeGroup === 'subvention' 
            ? 'bg-white text-slate-900 shadow-sm' 
            : 'text-slate-500 hover:text-slate-700'
        }`}
      >
        Subvention
      </button>
    </div>
  );
};

export default ProgramToggle;
