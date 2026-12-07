import React, { useState } from 'react';
import { GalaxyCanvasGame } from './components/GalaxyCanvasGame';
import { JavaCodeExplorer } from './components/JavaCodeExplorer';

type ActiveView = 'PLAY' | 'SOURCE';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('PLAY');

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      {/* Three-Zone Single-Row Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#070B14]/95 sticky top-0 z-30 backdrop-blur-sm">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('PLAY');
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Galaxy Defender
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => setActiveView('PLAY')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'PLAY' ? 'text-white underline underline-offset-8 decoration-sky-400' : ''
              }`}
            >
              Playable Demo
            </button>
            <button
              type="button"
              onClick={() => setActiveView('SOURCE')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'SOURCE' ? 'text-white underline underline-offset-8 decoration-sky-400' : ''
              }`}
            >
              Java Source Code
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveView(activeView === 'PLAY' ? 'SOURCE' : 'PLAY')}
              className="px-4 py-2 text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeView === 'PLAY' ? 'Inspect Java Code' : 'Launch Game'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              {activeView === 'PLAY'
                ? 'Galaxy Defender · Interactive Simulation'
                : 'Java Swing & Q-Learning Source Project'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {activeView === 'PLAY'
                ? 'Live browser edition mirroring the Java Swing game loop, weapon upgrades, boss waves, and Bellman Q-Learning enemy AI.'
                : 'Complete 15-class Java OOP architecture ready for IntelliJ IDEA, ImageIO sprites, and Java Sound audio.'}
            </p>
          </div>

          <div className="flex md:hidden items-center gap-1 p-1 bg-[#0E1525] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveView('PLAY')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeView === 'PLAY' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              Playable Demo
            </button>
            <button
              type="button"
              onClick={() => setActiveView('SOURCE')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeView === 'SOURCE' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              Java Source
            </button>
          </div>
        </div>

        {activeView === 'PLAY' ? <GalaxyCanvasGame /> : <JavaCodeExplorer />}
      </main>
    </div>
  );
}
