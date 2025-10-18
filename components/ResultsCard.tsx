import React from 'react';

interface ResultsCardProps {
  score: number;
  totalQuestions: number;
  onRestart: () => void;
}

const ScoreRing: React.FC<{ score: number, total: number }> = ({ score, total }) => {
    const percentage = total > 0 ? (score / total) * 100 : 0;
    const circumference = 2 * Math.PI * 54; // 2 * pi * radius
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
        <div className="relative w-48 h-48">
            <svg className="w-full h-full" viewBox="0 0 120 120">
                <circle
                    className="text-slate-700"
                    strokeWidth="8"
                    stroke="currentColor"
                    fill="transparent"
                    r="54"
                    cx="60"
                    cy="60"
                />
                <circle
                    className="text-cyan-400"
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="54"
                    cx="60"
                    cy="60"
                    transform="rotate(-90 60 60)"
                    style={{ transition: 'stroke-dashoffset 1.5s ease-in-out' }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <p className="text-4xl font-bold text-white">{score}</p>
                 <p className="text-slate-400">/ {total}</p>
            </div>
        </div>
    );
};


const ResultsCard: React.FC<ResultsCardProps> = ({ score, totalQuestions, onRestart }) => {
  const scorePercentage = (score / totalQuestions) * 100;
  
  const getPerformanceMessage = () => {
    if (scorePercentage >= 80) return "Excellent work! You have a strong grasp of the material.";
    if (scorePercentage >= 60) return "Good job! You have a solid understanding.";
    if (scorePercentage >= 40) return "You're on the right track. A little more practice will help.";
    return "Keep trying! Reviewing the material will boost your score.";
  }
  
  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 p-8 rounded-2xl shadow-2xl shadow-slate-900/50 text-center w-full max-w-md animate-fade-in-up">
      <h2 className="text-3xl font-bold text-cyan-400 mb-4">Assessment Complete!</h2>
      <p className="text-slate-400 mb-8">Here's your final score:</p>

      <div className="flex justify-center mb-8">
        <ScoreRing score={score} total={totalQuestions} />
      </div>
      
      <p className="text-lg mb-8 text-slate-300">{getPerformanceMessage()}</p>

      <button
        onClick={onRestart}
        className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-300 text-lg shadow-lg shadow-cyan-500/20"
      >
        Take Another Quiz
      </button>
    </div>
  );
};

export default ResultsCard;