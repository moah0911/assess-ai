import React, { useState } from 'react';
import { Question, AssessmentState, QuestionBatch, DifficultyLevel } from './types';
import { TOTAL_QUESTIONS } from './constants';
import { generateQuestionBatch } from './services/geminiService';
import QuestionCard from './components/QuestionCard';
import ProgressBar from './components/ProgressBar';
import ResultsCard from './components/ResultsCard';
import Spinner from './components/Spinner';

declare global {
  interface Window {
    pdfjsLib: any;
  }
}

const extractTextFromPdf = async (file: File): Promise<string> => {
    if (typeof window.pdfjsLib === 'undefined') {
      throw new Error('The PDF processing library (pdf.js) is not loaded.');
    }
  
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js`;
  
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument(arrayBuffer).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      try {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n';
      } catch (pageError) {
        console.error(`Error processing page ${i}:`, pageError);
      }
    }
  
    return fullText;
  };

const App: React.FC = () => {
  const [assessmentState, setAssessmentState] = useState<AssessmentState>(AssessmentState.NOT_STARTED);
  const [questionSets, setQuestionSets] = useState<QuestionBatch | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0); 
  const [currentDifficulty, setCurrentDifficulty] = useState<DifficultyLevel>('medium');
  const [questionIndices, setQuestionIndices] = useState({ easy: 0, medium: 0, hard: 0 });
  const [score, setScore] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
        if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
            setError("File is too large. Please select a file smaller than 5MB.");
            setFile(null);
            return;
        }
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleStart = async () => {
    if (!file) {
      setError("Please select a PDF file to begin.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
        const fileContent = await extractTextFromPdf(file);
        if (!fileContent.trim()) {
            throw new Error("Could not extract any text from the PDF. It might be an image-based PDF or corrupted.");
        }
        const batch = await generateQuestionBatch(fileContent);
        
        if(!batch.medium?.length) {
            throw new Error("Failed to generate medium difficulty questions to start the assessment.");
        }

        setQuestionSets(batch);
        setCurrentQuestion(batch.medium[0]);
        setQuestionIndices({ easy: 0, medium: 1, hard: 0 }); 
        setAssessmentState(AssessmentState.IN_PROGRESS);
    } catch (e: any) {
        setError(e.message || "Could not process the PDF or generate questions. Please try a different file.");
        console.error(e);
    } finally {
        setIsLoading(false);
    }
  };

  const getNextQuestion = (nextDifficulty: DifficultyLevel, currentIndices: { easy: number; medium: number; hard: number; }) => {
    if (!questionSets) return { question: null, newIndices: currentIndices };
    
    let question = questionSets[nextDifficulty][currentIndices[nextDifficulty]];
    const newIndices = { ...currentIndices };
    let finalDifficulty = nextDifficulty;

    if (!question) {
        if (nextDifficulty === 'hard' && questionSets.medium[currentIndices.medium]) {
            finalDifficulty = 'medium';
        } else if (nextDifficulty === 'easy' && questionSets.medium[currentIndices.medium]) {
            finalDifficulty = 'medium';
        } else if (questionSets.easy[currentIndices.easy]) { 
            finalDifficulty = 'easy';
        } else if (questionSets.hard[currentIndices.hard]) {
            finalDifficulty = 'hard';
        } else {
             return { question: null, newIndices: currentIndices, finalDifficulty };
        }
        question = questionSets[finalDifficulty][currentIndices[finalDifficulty]];
    }

    newIndices[finalDifficulty]++;
    return { question, newIndices, finalDifficulty };
  };

  const handleAnswer = (isCorrect: boolean) => {
    if (isCorrect) {
      setScore(prev => prev + 1);
    }

    if (currentQuestionIndex >= TOTAL_QUESTIONS - 1) {
      setAssessmentState(AssessmentState.COMPLETED);
      return;
    }

    let nextDifficulty: DifficultyLevel = currentDifficulty;
    if (currentDifficulty === 'hard') {
      nextDifficulty = isCorrect ? 'hard' : 'medium';
    } else if (currentDifficulty === 'medium') {
      nextDifficulty = isCorrect ? 'hard' : 'easy';
    } else { // easy
      nextDifficulty = isCorrect ? 'medium' : 'easy';
    }
    
    const { question: nextQuestion, newIndices, finalDifficulty } = getNextQuestion(nextDifficulty, questionIndices);

    if (nextQuestion) {
      setCurrentQuestion(nextQuestion);
      setCurrentDifficulty(finalDifficulty);
      setQuestionIndices(newIndices);
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setAssessmentState(AssessmentState.COMPLETED);
    }
  };

  const handleRestart = () => {
    setAssessmentState(AssessmentState.NOT_STARTED);
    setQuestionSets(null);
    setCurrentQuestion(null);
    setCurrentQuestionIndex(0);
    setCurrentDifficulty('medium');
    setQuestionIndices({ easy: 0, medium: 0, hard: 0 });
    setScore(0);
    setFile(null);
    setError(null);
  };

  const renderContent = () => {
    if (isLoading) {
       return (
         <div className="flex flex-col items-center justify-center p-8 bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-2xl shadow-lg">
           <Spinner />
           <p className="mt-4 text-slate-300 text-lg">Analyzing your PDF & generating questions...</p>
           <p className="mt-2 text-sm text-slate-500">This may take a moment.</p>
         </div>
       );
    }

    switch (assessmentState) {
      case AssessmentState.NOT_STARTED:
        return (
          <div className="text-center bg-slate-800/50 backdrop-blur-sm border border-slate-700 p-10 rounded-2xl shadow-2xl shadow-slate-900/50 max-w-xl mx-auto animate-fade-in-up">
            <h1 className="text-4xl font-bold mb-3">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-500">Adaptive AI Assessment</span>
            </h1>
            <p className="text-slate-300 mb-8 max-w-md mx-auto">Upload a PDF document to generate a personalized quiz based on its content.</p>
            
            <label htmlFor="file-upload" className="w-full mb-4 cursor-pointer bg-slate-900/50 border-2 border-dashed border-slate-600 hover:border-cyan-500 hover:bg-slate-800/50 text-slate-400 font-bold py-10 px-8 rounded-lg text-lg transition-colors duration-300 flex flex-col items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-4-4V6a4 4 0 014-4h10a4 4 0 014 4v6a4 4 0 01-4 4H7z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.5 12a.5.5 0 01.5.5v2.5a.5.5 0 01-1 0V13a.5.5 0 01.5-.5zM9 12h6" />
                </svg>
                {file ? <span className="text-cyan-400">{file.name}</span> : 'Click to select or drag & drop PDF'}
            </label>
            <input id="file-upload" type="file" className="hidden" onChange={handleFileChange} accept="application/pdf" />

            {error && <p className="text-red-400 my-4 bg-red-500/10 p-3 rounded-lg">{error}</p>}

            <button
              onClick={handleStart}
              disabled={!file}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-8 rounded-lg text-lg transition-colors duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed shadow-lg shadow-cyan-500/20 disabled:shadow-none"
            >
              Start Assessment
            </button>
          </div>
        );
      case AssessmentState.IN_PROGRESS:
        return (
          <div className="w-full max-w-3xl">
            <ProgressBar current={currentQuestionIndex} total={TOTAL_QUESTIONS} />
            {currentQuestion && (
              <QuestionCard
                question={currentQuestion}
                onAnswer={handleAnswer}
                questionNumber={currentQuestionIndex + 1}
                totalQuestions={TOTAL_QUESTIONS}
              />
            )}
          </div>
        );
      case AssessmentState.COMPLETED:
        return (
          <ResultsCard
            score={score}
            totalQuestions={TOTAL_QUESTIONS}
            onRestart={handleRestart}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-white flex flex-col items-center justify-center p-4 font-sans">
      <style>{`
        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-in-out;
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
            animation: fadeIn 0.5s ease-in-out;
        }
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
      `}</style>
      <main className="w-full flex items-center justify-center">
        {renderContent()}
      </main>
      <footer className="text-slate-600 text-sm mt-8 absolute bottom-4">
          Powered by Gemini
      </footer>
    </div>
  );
};

export default App;