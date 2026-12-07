import React, { useState } from 'react';
import { Copy, Check, Download, FolderOpen, FileCode2, Layers, Cpu } from 'lucide-react';
import { JAVA_FILES } from '../data/javaSourceFiles';

export const JavaCodeExplorer: React.FC = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeFile = JAVA_FILES[selectedIndex];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/x-java-source;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-10">
      {/* Architecture & OOP Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white mb-1.5">Abstraction</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            <code className="text-sky-300">GameObject.java</code> defines the abstract entity contract (<code className="text-slate-300">update(dt)</code>, <code className="text-slate-300">render(g)</code>) shared across every ship, projectile, and pickup.
          </p>
        </div>
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white mb-1.5">Inheritance</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            <code className="text-sky-300">Player</code>, <code className="text-sky-300">Enemy</code>, <code className="text-sky-300">Bullet</code>, <code className="text-sky-300">PowerUp</code>, and <code className="text-sky-300">Particle</code> extend <code className="text-slate-300">GameObject</code>, while <code className="text-sky-300">BossEnemy</code> extends <code className="text-slate-300">Enemy</code>.
          </p>
        </div>
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white mb-1.5">Polymorphism</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            <code className="text-sky-300">GamePanel</code> updates and renders heterogeneous <code className="text-slate-300">ArrayList&lt;Enemy&gt;</code> entities uniformly while <code className="text-sky-300">BossEnemy</code> overrides AI phases, radial attacks, and boss HUD rendering.
          </p>
        </div>
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white mb-1.5">Encapsulation</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            State integrity is guarded via private fields and validated mutators inside <code className="text-sky-300">Player</code>, <code className="text-sky-300">ScoreManager</code>, <code className="text-sky-300">LevelManager</code>, and <code className="text-sky-300">EnemyAI</code>.
          </p>
        </div>
      </section>

      {/* Interactive Java Project Explorer */}
      <section className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-5 items-start">
        {/* File Tree */}
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300 pb-3 mb-3 border-b border-slate-800">
            <FolderOpen className="w-4 h-4 text-sky-400" />
            <span>galaxy-defender-java/src/com/galaxydefender</span>
          </div>
          <ul className="space-y-1">
            {JAVA_FILES.map((file, idx) => {
              const active = idx === selectedIndex;
              return (
                <li key={file.filename}>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs font-mono rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                        : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    <span className="truncate">{file.filename}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Code Viewer */}
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="font-mono text-sm font-semibold text-white">{activeFile.filename}</h3>
                <span className="text-xs text-slate-500">·</span>
                <span className="text-xs text-sky-400">{activeFile.oopConcept}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{activeFile.purpose}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile(activeFile.filename, activeFile.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .java</span>
              </button>
            </div>
          </div>

          <div className="max-h-[560px] overflow-auto bg-[#070B14] p-5">
            <pre className="font-mono text-xs leading-6 text-slate-200 whitespace-pre">
              <code>{activeFile.code}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* IntelliJ IDEA & External Assets Setup Guide */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-sky-400" />
            <h3 className="font-display text-lg font-semibold text-white">
              Run in IntelliJ IDEA
            </h3>
          </div>
          <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside leading-relaxed">
            <li>
              Install <strong className="text-white">JDK 17 or JDK 21</strong> (Amazon Corretto, Temurin, or Oracle JDK).
            </li>
            <li>
              Open IntelliJ IDEA and click <strong className="text-white">New Project</strong> → select <strong className="text-white">Java</strong> (Build system: IntelliJ) and name it <code className="text-sky-300">GalaxyDefender</code>.
            </li>
            <li>
              Inside <code className="text-sky-300">src/</code>, right-click and create package <code className="text-sky-300">com.galaxydefender</code>, then place all 15 <code className="text-slate-200">.java</code> files from <code className="text-sky-300">galaxy-defender-java/src/com/galaxydefender/</code> inside it.
            </li>
            <li>
              Open <code className="text-sky-300">Main.java</code> and click the green <strong className="text-white">Run &apos;Main.main()&apos;</strong> button.
            </li>
          </ol>
        </div>

        <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-amber-400" />
            <h3 className="font-display text-lg font-semibold text-white">
              Optional Custom Sprites &amp; WAV Audio
            </h3>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            The game launches immediately using procedural Java2D sprites and synthesized Java Sound PCM audio. To use your own artwork or audio clips:
          </p>
          <pre className="font-mono text-xs bg-[#070B14] border border-slate-800 rounded-lg p-4 text-slate-300 overflow-x-auto">
{`GalaxyDefender/
├── src/com/galaxydefender/
│   └── (15 Java source files)
└── resources/
    ├── images/
    │   ├── player.png
    │   ├── enemy_scout.png
    │   ├── enemy_zigzag.png
    │   ├── enemy_sniper.png
    │   ├── enemy_bomber.png
    │   └── boss.png
    └── sounds/
        ├── shoot.wav
        ├── explosion.wav
        ├── powerup.wav
        ├── coin.wav
        ├── hit.wav
        └── bgm.wav`}
          </pre>
        </div>
      </section>
    </div>
  );
};
