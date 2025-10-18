import React, { useState, useEffect } from 'react';
import { Question } from '../types';

interface QuestionCardProps {
  question: Question;
  onAnswer: (isCorrect: boolean) => void;
  questionNumber: number;
  totalQuestions: number;
}

const QuestionCard: React.FC<QuestionCardProps> = ({ question, onAnswer, questionNumber, totalQuestions }) => {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  useEffect(() => {
    setSelectedAnswer(null);
    setIsAnswered(false);
  }, [question]);

  const handleOptionClick = (option: string) => {
    if (isAnswered) return;
    setSelectedAnswer(option);
    setIsAnswered(true);
  };

  const handleNextClick = () => {
    if (!selectedAnswer) return;
    const isCorrect = selectedAnswer === question.correctAnswer;
    onAnswer(isCorrect);
  };

  const getButtonClass = (option: string) => {
    if (!isAnswered) {
      return 'bg-slate-700 hover:bg-slate-600 border-transparent';
    }
    if (option === question.correctAnswer) {
      return 'bg-green-500/20 border-green-500 text-green-300 ring-2 ring-green-500';
    }
    if (option === selectedAnswer && option !== question.correctAnswer) {
      return 'bg-red-500/20 border-red-500 text-red-300';
    }
    return 'bg-slate-800/60 border-transparent opacity-60';
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 p-8 rounded-2xl shadow-2xl shadow-slate-900/50 w-full max-w-3xl animate-fade-in-up">
      <div className="mb-8">
        <p className="text-sm font-medium text-cyan-400">Question {questionNumber} of {totalQuestions}</p>
        <h2 className="text-3xl font-bold mt-2 text-slate-100">{question.question}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleOptionClick(option)}
            disabled={isAnswered}
            className={`w-full p-4 rounded-lg text-left text-lg transition-all duration-300 border ${getButtonClass(option)} ${!isAnswered ? 'cursor-pointer' : 'cursor-default'}`}
          >
            {option}
          </button>
        ))}
      </div>
      {isAnswered && (
        <div className="mt-6 animate-fade-in">
          <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-700">
            <h3 className="font-bold text-lg text-cyan-400">Explanation</h3>
            <p className="mt-2 text-slate-300">{question.explanation}</p>
          </div>
          <button 
            onClick={handleNextClick}
            className="w-full mt-6 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-300 text-lg shadow-lg shadow-cyan-500/20"
          >
            Next Question
          </button>
        </div>
      )}
    </div>
  );
};

export default QuestionCard;