
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { createInitialGrid, shuffleGrid, checkWin, generateMathProblem } from './services/mathService';
import { Grid } from './types';
import { MORANDI_COLORS, TEXT_COLORS, GRID_SIZE } from './constants';

// 简单的五彩纸屑组件
const Confetti: React.FC = () => {
  const pieces = Array.from({ length: 50 });
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((_, i) => (
        <div
          key={i}
          className="absolute w-2 h-2 rounded-sm animate-ping"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-10px`,
            backgroundColor: Object.values(MORANDI_COLORS)[Math.floor(Math.random() * 8)],
            animation: `confetti-fall ${2 + Math.random() * 3}s linear forwards`,
            animationDelay: `${Math.random() * 2}s`,
            transform: `rotate(${Math.random() * 360}deg)`,
          }}
        />
      ))}
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

const App: React.FC = () => {
  const [grid, setGrid] = useState<Grid>(createInitialGrid());
  const [steps, setSteps] = useState(0);
  const [time, setTime] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [tutorMessage, setTutorMessage] = useState<string>("欢迎来到智慧算术华容道！点击方块移动，或点击下方按钮开始。");
  const [isThinking, setIsThinking] = useState(false);

  const timerRef = useRef<number | null>(null);

  const initGame = useCallback(() => {
    const initial = createInitialGrid();
    const shuffled = shuffleGrid(initial, 120);
    setGrid(shuffled);
    setSteps(0);
    setTime(0);
    setIsWon(false);
    setIsStarted(true);
    setTutorMessage("挑战开始！算出算式结果，按 1-8 顺序排好方块。");
    
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setTime(prev => prev + 1);
    }, 1000);
  }, []);

  useEffect(() => {
    if (isStarted && checkWin(grid)) {
      setIsWon(true);
      setIsStarted(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
      getTutorFeedback();
    }
  }, [grid, isStarted]);

  async function getTutorFeedback() {
    setIsThinking(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `你是一名亲切的小学数学老师。一名三年级学生刚刚完成了《智慧算术华容道》游戏。表现如下：步数 ${steps} 步，用时 ${time} 秒。请写一段简短的鼓励话语（50字以内）。`;
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      setTutorMessage(response.text || "太棒了！你的逻辑和计算能力都很出色！");
    } catch (error) {
      setTutorMessage(`挑战成功！用时${time}秒，共计${steps}步。你是数学小天才！`);
    } finally {
      setIsThinking(false);
    }
  }

  const handleBlockClick = (index: number) => {
    if (!isStarted && !isWon) {
      initGame();
      return;
    }
    if (isWon) return;

    const emptyIndex = grid.findIndex(b => b.id === 0);
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;
    const emptyRow = Math.floor(emptyIndex / GRID_SIZE);
    const emptyCol = emptyIndex % GRID_SIZE;

    const isAdjacent = (Math.abs(row - emptyRow) === 1 && col === emptyCol) ||
                       (Math.abs(col - emptyCol) === 1 && row === emptyRow);

    if (isAdjacent) {
      const newGrid = [...grid];
      [newGrid[index], newGrid[emptyIndex]] = [newGrid[emptyIndex], newGrid[index]];
      setGrid(newGrid);
      setSteps(prev => prev + 1);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 bg-[#f8f9fa] select-none overflow-y-auto pb-12">
      {isWon && <Confetti />}
      
      <div className="w-full max-w-[500px] mb-6 text-center">
        <h1 className="text-3xl font-bold text-[#457b9d] mb-2 tracking-tight">智慧算术华容道</h1>
        <div className="flex justify-between px-6 py-2 bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="text-left"><span className="text-xs text-gray-400 block uppercase font-bold">步数</span><span className="text-xl font-bold text-[#E29578]">{steps}</span></div>
          <div className="text-right"><span className="text-xs text-gray-400 block uppercase font-bold">用时</span><span className="text-xl font-bold text-[#84A59D]">{time}s</span></div>
        </div>
      </div>

      <div className="relative p-2 bg-[#a8dadc] rounded-2xl shadow-xl w-full max-w-[450px] aspect-square flex flex-wrap overflow-hidden">
        {grid.map((block, idx) => (
          <div key={idx} onClick={() => handleBlockClick(idx)} className="w-1/3 h-1/3 p-1 transition-all duration-300">
            <div className={`w-full h-full rounded-xl flex flex-col items-center justify-center transition-all active:scale-90 cursor-pointer block-shadow ${block.id === 0 ? 'opacity-0 pointer-events-none' : MORANDI_COLORS[block.id]} ${TEXT_COLORS[block.id]}`}>
              <span className="text-xl sm:text-2xl font-bold">{block.problem}</span>
            </div>
          </div>
        ))}
        
        {isWon && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center z-20 animate-[bounce-in_0.6s_ease-out_forwards]">
            <div className="w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center mb-4 shadow-lg animate-bounce">
              <span className="text-4xl">🏆</span>
            </div>
            <h2 className="text-4xl font-black text-[#457b9d] mb-1">太厉害了!</h2>
            <p className="text-gray-500 font-medium mb-6">逻辑大师，计算精准！</p>
            <div className="flex gap-4 mb-8">
              <div className="bg-gray-50 px-4 py-2 rounded-lg border border-gray-100">
                <div className="text-[10px] text-gray-400 font-bold uppercase">总步数</div>
                <div className="text-lg font-bold text-[#E29578]">{steps}</div>
              </div>
              <div className="bg-gray-50 px-4 py-2 rounded-lg border border-gray-100">
                <div className="text-[10px] text-gray-400 font-bold uppercase">总用时</div>
                <div className="text-lg font-bold text-[#84A59D]">{time}s</div>
              </div>
            </div>
            <button 
              onClick={initGame} 
              className="bg-[#457b9d] text-white px-10 py-3 rounded-full font-bold shadow-xl hover:scale-105 active:scale-95 transition-transform"
            >
              再次应战
            </button>
          </div>
        )}
      </div>

      <button onClick={initGame} className="mt-8 bg-[#E29578] text-white px-12 py-3 rounded-full text-lg font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all">
        {isStarted ? "重新开始" : "开始挑战"}
      </button>

      <div className="w-full max-w-[500px] mt-8 bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 relative">
        <div className="w-12 h-12 bg-[#84A59D] rounded-full flex items-center justify-center text-white text-2xl shadow-inner">🎓</div>
        <div className="flex-1 text-sm sm:text-base text-[#1d3557] font-medium italic">
          {isThinking ? <span className="animate-pulse">老师正在思考点评...</span> : tutorMessage}
        </div>
      </div>

      <footer className="mt-12 text-gray-400 text-xs text-center border-t border-gray-100 pt-6 w-full max-w-[500px]">
        <p className="tracking-widest">人工智能程序设计作品</p>
        <p className="mt-2 font-bold text-gray-600 text-sm opacity-80">作者：刘桓语</p>
      </footer>

      <style>{`
        @keyframes bounce-in {
          0% { transform: scale(0.3); opacity: 0; }
          50% { transform: scale(1.05); opacity: 1; }
          70% { transform: scale(0.9); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default App;
