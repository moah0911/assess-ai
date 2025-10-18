import React from 'react';

interface ProgressBarProps {
  current: number;
  total: number;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ current, total }) => {
  const percentage = total > 0 ? ((current + 1) / total) * 100 : 0;

  return (
    <div className="w-full mb-8">
       <div className="flex justify-between items-center mb-2">
         <span className="text-sm font-medium text-cyan-400">Progress</span>
         <span className="text-sm font-semibold text-slate-300">{Math.round(percentage)}%</span>
       </div>
       <div className="w-full bg-slate-700/50 rounded-full h-3">
         <div
           className="bg-gradient-to-r from-cyan-500 to-teal-400 h-3 rounded-full transition-all duration-500 ease-out shadow-md shadow-cyan-500/30"
           style={{ width: `${percentage}%` }}
         ></div>
       </div>
    </div>
  );
};

export default ProgressBar;