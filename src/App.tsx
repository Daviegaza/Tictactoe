import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { CellValue, GameLevel } from './types/game.types';
import { checkWinner, getBestAIMove, isDraw, LEVEL_CONFIGS } from './utils/gameLogic';
import './App.css';

type Screen = 'home' | 'game';
type Result = 'playing' | 'won' | 'lost' | 'draw';

const DIFFICULTIES: GameLevel[] = ['easy', 'medium', 'hard', 'expert'];

const MODE_CARDS = [
  { id: 'classic', icon: 'XO', title: 'Classic', copy: 'Play vs Nova AI', tone: 'blue' },
  { id: 'online', icon: '◎', title: 'Online', copy: 'Play vs Players', tone: 'green' },
  { id: 'tournament', icon: '♛', title: 'Tournament', copy: 'Compete & Win', tone: 'purple' },
  { id: 'daily', icon: '★', title: 'Daily Challenge', copy: 'Fresh puzzle today', tone: 'orange' },
] as const;

const FEATURE_CARDS = [
  { id: 'rewards', icon: '▣', title: 'Daily Rewards', copy: 'Collect now!', badge: 1 },
  { id: 'leaderboard', icon: 'Ⅰ', title: 'Leaderboard', copy: 'Top players' },
  { id: 'shop', icon: '◆', title: 'Gem Shop', copy: 'Great deals!' },
  { id: 'missions', icon: '✓', title: 'Missions', copy: 'Complete & earn', badge: 2 },
] as const;

const wagerFor = (level: GameLevel) => ({ easy: 50, medium: 100, hard: 150, expert: 200 })[level];
const prettyNumber = (value: number) => new Intl.NumberFormat('en-US').format(value);

interface TopBarProps {
  coins: number;
  gems: number;
  hearts: number;
  compact?: boolean;
  onSettings: () => void;
  onHome?: () => void;
  onToast: (message: string) => void;
}

function TopBar({ coins, gems, hearts, compact, onSettings, onHome, onToast }: TopBarProps) {
  return (
    <header className={`topbar ${compact ? 'topbar--compact' : ''}`}>
      <button className="mini-logo" onClick={onHome} aria-label="Go to home">
        <span>TIC</span><span>TAC</span><span>TOE</span>
      </button>
      {!compact && (
        <div className="profile-chip">
          <div className="avatar" aria-hidden="true"><span>G</span><i>25</i></div>
          <div className="profile-copy"><strong>GameMaster</strong><span><b>♛</b> 3245 <small>BEST 5680</small></span></div>
        </div>
      )}
      {compact && <div className="rank-chip"><span>♛</span><strong>3245</strong><small>BEST: 5680</small></div>}
      <div className="resource-row">
        <button className="resource-pill coins" onClick={() => onToast('Coin shop is warming up!')}><i>●</i><strong>{prettyNumber(coins)}</strong><b>+</b></button>
        <button className="resource-pill gems" onClick={() => onToast('Gem packs coming soon!')}><i>◆</i><strong>{prettyNumber(gems)}</strong><b>+</b></button>
        <button className="resource-pill hearts" onClick={() => onToast('Hearts refill in 29:35')}><i>♥</i><strong>{hearts}</strong><b>+</b><small>29:35</small></button>
        <button className="settings-button" onClick={onSettings} aria-label="Open settings">⚙</button>
      </div>
    </header>
  );
}

function NeonMark({ value, small = false }: { value: 'X' | 'O'; small?: boolean }) {
  return <span className={`neon-mark neon-mark--${value.toLowerCase()} ${small ? 'neon-mark--small' : ''}`}>{value}</span>;
}

interface HomeScreenProps {
  coins: number; gems: number; hearts: number; difficulty: GameLevel; rewardClaimed: boolean;
  onDifficulty: (level: GameLevel) => void; onPlay: () => void; onFeature: (id: string) => void;
  onSettings: () => void; onToast: (message: string) => void;
}

function HomeScreen({ coins, gems, hearts, difficulty, rewardClaimed, onDifficulty, onPlay, onFeature, onSettings, onToast }: HomeScreenProps) {
  return (
    <main className="home-screen">
      <div className="starfield" aria-hidden="true" />
      <TopBar coins={coins} gems={gems} hearts={hearts} onSettings={onSettings} onToast={onToast} />
      <div className="home-scroll">
        <section className="hero-panel" aria-labelledby="hero-title">
          <div className="orb orb--one" aria-hidden="true">O</div><div className="orb orb--two" aria-hidden="true">X</div><div className="orb orb--three" aria-hidden="true">O</div>
          <div className="hero-copy">
            <span className="eyebrow"><i /> COSMIC SEASON 08 <i /></span>
            <h1 id="hero-title" className="hero-logo" aria-label="Tic Tac Toe"><span>TIC</span><span>TAC</span><span>TOE</span></h1>
            <p>Think fast. Strike smart. Rule the grid.</p>
            <div className="difficulty-switch" aria-label="Choose difficulty">
              {DIFFICULTIES.map((level) => <button key={level} className={difficulty === level ? 'active' : ''} onClick={() => onDifficulty(level)}>{level}</button>)}
            </div>
            <button className="play-button" onClick={onPlay}><span>Play now</span><i>›</i></button>
            <small className="entry-note">Entry {wagerFor(difficulty)} coins · Win up to {wagerFor(difficulty) * 4}</small>
          </div>
          <div className="hero-board" aria-hidden="true">
            <div className="board-glow" />
            {(['X', 'O', null, 'O', 'X', null, null, 'X', 'O'] as CellValue[]).map((cell, index) => <div className="preview-cell" key={index}>{cell && <NeonMark value={cell} small />}</div>)}
            <div className="preview-strike" />
          </div>
          <div className="reference-difficulty" aria-label="Choose difficulty">
            {DIFFICULTIES.map((level) => (
              <button key={level} onClick={() => onDifficulty(level)} aria-label={`Select ${level} difficulty`} />
            ))}
          </div>
          <button className="hero-play-hotspot" onClick={onPlay} aria-label={`Play ${difficulty} match`} />
        </section>

        <section className="mode-section" aria-labelledby="mode-title">
          <div className="section-heading"><div><span>Choose your arena</span><h2 id="mode-title">Game modes</h2></div><button onClick={() => onToast('More arenas unlock at level 30')}>View all <b>›</b></button></div>
          <div className="mode-grid">
            {MODE_CARDS.map((mode) => (
              <button className={`mode-card mode-card--${mode.tone}`} key={mode.id} onClick={mode.id === 'classic' ? onPlay : () => onToast(`${mode.title} unlocks soon — Classic is ready now!`)}>
                <span className="mode-icon">{mode.id === 'classic' ? <><b>X</b><i>O</i></> : mode.icon}</span><strong>{mode.title}</strong><small>{mode.copy}</small>{mode.id !== 'classic' && <em>SOON</em>}
              </button>
            ))}
          </div>
        </section>

        <section className="feature-grid" aria-label="Rewards and features">
          {FEATURE_CARDS.map((feature) => (
            <button className="feature-card" key={feature.id} onClick={() => onFeature(feature.id)}>
              <span>{feature.id === 'rewards' && rewardClaimed ? '✓' : feature.icon}</span><div><strong>{feature.title}</strong><small>{feature.id === 'rewards' && rewardClaimed ? 'Claimed today' : feature.copy}</small></div>
              {'badge' in feature && !rewardClaimed && <i>{feature.badge}</i>}
            </button>
          ))}
        </section>

        <button className="event-banner" onClick={() => onToast('Summer Showdown begins this weekend!')}>
          <div className="event-wave" /><div className="event-copy"><span>Limited time · 8D 12H</span><strong>Summer <b>Showdown</b></strong><small>Win matches, climb the ranks and earn cosmic rewards.</small></div>
          <div className="event-loot" aria-hidden="true"><i>◆</i><b>●</b><em>★</em></div><div className="event-cta">Join now <b>›</b></div>
        </button>
      </div>
      <BottomNav active="home" onHome={() => undefined} onPlay={onPlay} onToast={onToast} />
    </main>
  );
}

interface BottomNavProps { active: 'home' | 'play'; onHome: () => void; onPlay: () => void; onToast: (message: string) => void; }
function BottomNav({ active, onHome, onPlay, onToast }: BottomNavProps) {
  const items = [
    { id: 'home', icon: '⌂', label: 'Home', action: onHome }, { id: 'play', icon: '✕', label: 'Play', action: onPlay },
    { id: 'trophy', icon: '♛', label: 'Trophy', action: () => onToast('You are #42 this season') },
    { id: 'shop', icon: '▢', label: 'Shop', action: () => onToast('New bundles arrive tomorrow') },
    { id: 'profile', icon: '●', label: 'Profile', action: () => onToast('Profile card updated') },
  ];
  return <nav className="bottom-nav" aria-label="Main navigation">{items.map((item) => <button key={item.id} className={active === item.id ? 'active' : ''} onClick={item.action}><span>{item.icon}</span><small>{item.label}</small></button>)}</nav>;
}

interface GameScreenProps {
  coins: number; gems: number; hearts: number; difficulty: GameLevel; onCoins: (delta: number) => void; onGems: (delta: number) => void;
  onHeartLost: () => void; onHome: () => void; onSettings: () => void; onToast: (message: string) => void;
}

function GameScreen({ coins, gems, hearts, difficulty, onCoins, onGems, onHeartLost, onHome, onSettings, onToast }: GameScreenProps) {
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('O');
  const [result, setResult] = useState<Result>('playing');
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [history, setHistory] = useState<CellValue[][]>([]);
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const [round, setRound] = useState(1);
  const [playerRounds, setPlayerRounds] = useState(0);
  const [aiRounds, setAiRounds] = useState(0);
  const [combo, setCombo] = useState(1);
  const [paused, setPaused] = useState(false);
  const moves = board.filter(Boolean).length;
  const isThinking = turn === 'X' && result === 'playing';
  const matchOver = playerRounds >= 2 || aiRounds >= 2;

  const settleBoard = useCallback((next: CellValue[]) => {
    const outcome = checkWinner(next);
    if (outcome.winner) {
      setWinningLine(outcome.line);
      if (outcome.winner === 'O') { setResult('won'); setPlayerRounds((value) => value + 1); setCombo((value) => Math.min(9, value + 1)); onCoins(wagerFor(difficulty) * 3); }
      else { setResult('lost'); setAiRounds((value) => value + 1); setCombo(1); onHeartLost(); }
      return true;
    }
    if (isDraw(next)) { setResult('draw'); setCombo(1); return true; }
    return false;
  }, [difficulty, onCoins, onHeartLost]);

  const placePlayerMark = useCallback((index: number) => {
    if (turn !== 'O' || result !== 'playing' || board[index]) return;
    const next = [...board] as CellValue[]; next[index] = 'O';
    setHistory((items) => [...items, board]); setBoard(next); setHintIndex(null);
    if (!settleBoard(next)) setTurn('X');
  }, [board, result, settleBoard, turn]);

  useEffect(() => {
    if (turn !== 'X' || result !== 'playing' || paused) return;
    const timer = window.setTimeout(() => {
      const virtualBoard = board.map((cell) => cell === 'X' ? 'O' : cell === 'O' ? 'X' : null) as CellValue[];
      const index = getBestAIMove(virtualBoard, difficulty); if (index < 0) return;
      const next = [...board] as CellValue[]; next[index] = 'X'; setBoard(next); if (!settleBoard(next)) setTurn('O');
    }, difficulty === 'expert' ? 850 : 620);
    return () => window.clearTimeout(timer);
  }, [board, difficulty, paused, result, settleBoard, turn]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setPaused((value) => !value); const cell = Number(event.key) - 1; if (cell >= 0 && cell < 9) placePlayerMark(cell); };
    window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown);
  }, [placePlayerMark]);

  const startNextRound = () => {
    const finished = playerRounds >= 2 || aiRounds >= 2;
    setBoard(Array(9).fill(null)); setHistory([]); setWinningLine(null); setHintIndex(null); setResult('playing'); setTurn('O');
    if (finished) { setPlayerRounds(0); setAiRounds(0); setRound(1); } else setRound((value) => Math.min(3, value + 1));
  };
  const buyWithCoins = (price: number, action: () => void) => { if (coins < price) { onToast('Not enough coins yet'); return; } onCoins(-price); action(); };
  const undo = () => {
    if (!history.length || result !== 'playing') { onToast('Make a move first'); return; }
    buyWithCoins(100, () => { const previous = history[history.length - 1]; setHistory((items) => items.slice(0, -1)); setBoard(previous); setTurn('O'); setWinningLine(null); setHintIndex(null); });
  };
  const hint = () => {
    if (turn !== 'O' || result !== 'playing') { onToast('Wait for your turn'); return; }
    if (hintIndex !== null) { onToast('The glowing cell is your best move'); return; }
    const choice = [4, 0, 2, 6, 8, 1, 3, 5, 7].find((index) => !board[index]); if (choice === undefined) return;
    buyWithCoins(100, () => setHintIndex(choice));
  };
  const powerMark = () => {
    if (turn !== 'O' || result !== 'playing') { onToast('Power Mark is only ready on your turn'); return; }
    if (gems < 75) { onToast('You need 75 gems'); return; }
    const choice = [4, 0, 2, 6, 8, 1, 3, 5, 7].find((index) => !board[index]); if (choice === undefined) return;
    onGems(-75); placePlayerMark(choice);
  };
  const shuffle = () => {
    if (turn !== 'O' || result !== 'playing' || moves < 2) { onToast('Shuffle unlocks after two moves'); return; }
    buyWithCoins(100, () => { const filled = board.filter(Boolean); const shuffled: CellValue[] = Array(9).fill(null); const slots = Array.from({ length: 9 }, (_, index) => index).sort(() => Math.random() - 0.5); filled.forEach((mark, index) => { shuffled[slots[index]] = mark; }); setHistory((items) => [...items, board]); setBoard(shuffled); setHintIndex(null); settleBoard(shuffled); });
  };
  const lineClass = useMemo(() => { if (!winningLine) return ''; const lines = ['0-1-2', '3-4-5', '6-7-8', '0-3-6', '1-4-7', '2-5-8', '0-4-8', '2-4-6']; return `win-line--${lines.indexOf(winningLine.join('-'))}`; }, [winningLine]);

  return (
    <main className="game-screen">
      <div className="starfield" aria-hidden="true" />
      <TopBar compact coins={coins} gems={gems} hearts={hearts} onSettings={onSettings} onHome={onHome} onToast={onToast} />
      <div className="arena-scroll">
        <section className="arena-status">
          <div className="player-card player-card--you"><span>You</span><div className="player-avatar">G</div><NeonMark value="O" small /><strong>♛ 1200</strong></div>
          <div className="turn-center"><div className={`turn-banner ${isThinking ? 'thinking' : ''}`}><NeonMark value={turn} small /><strong>{isThinking ? 'Nova is thinking' : 'Your turn'}</strong></div><div className="turn-metrics"><span><small>Moves</small><b>{moves} / 9</b></span><span><small>Combo</small><b>x{combo}</b></span></div></div>
          <div className="player-card player-card--ai"><span>Opponent</span><div className="player-avatar player-avatar--ai">N</div><NeonMark value="X" small /><strong>♛ 980</strong></div>
        </section>
        <section className="board-stage" aria-label="Tic-tac-toe board"><div className="board-shell"><div className="game-board">
          {board.map((cell, index) => <button key={index} className={`game-cell ${hintIndex === index ? 'hinted' : ''}`} onClick={() => placePlayerMark(index)} disabled={Boolean(cell) || turn !== 'O' || result !== 'playing'} aria-label={cell ? `Cell ${index + 1}: ${cell}` : `Place mark in cell ${index + 1}`}>{cell && <NeonMark value={cell} />}{hintIndex === index && !cell && <span className="hint-pulse">✦</span>}</button>)}
          {winningLine && <span className={`win-line ${lineClass}`} />}
        </div></div></section>
        <section className="objective-card"><div className="trophy-emblem">♛<span>★★★</span></div><div><span>Objective</span><strong>Win 2 rounds</strong><small>Outsmart Nova to claim bonus rewards.</small></div><div className="round-meter"><span>Round</span><strong>{round} / 3</strong><i><b className={round >= 1 ? 'filled' : ''} /><b className={round >= 2 ? 'filled' : ''} /><b className={round >= 3 ? 'filled' : ''} /></i></div></section>
        <section className="booster-grid" aria-label="Power ups"><button className="booster booster--blue" onClick={undo}><span>↶</span><strong>Undo</strong><small>● 100</small></button><button className="booster booster--green" onClick={hint}><span>☀</span><strong>Hint</strong><small>● 100</small></button><button className="booster booster--purple" onClick={powerMark}><span>✕</span><strong>Power Mark</strong><small>◆ 75</small></button><button className="booster booster--orange" onClick={shuffle}><span>⤨</span><strong>Shuffle</strong><small>● 100</small></button></section>
        <div className="score-strip"><span><NeonMark value="X" small /> <b>{aiRounds}</b></span><i /><span><NeonMark value="O" small /> <b>{playerRounds}</b></span></div>
        <button className="pause-button" onClick={() => setPaused(true)} aria-label="Pause game"><i /><i /></button>
      </div>
      {result !== 'playing' && <div className="result-layer" role="dialog" aria-modal="true" aria-label="Round result"><div className={`result-card result-card--${result}`}><div className="result-icon">{result === 'won' ? '♛' : result === 'lost' ? '✕' : '◎'}</div><span>{matchOver ? 'Match complete' : `Round ${round} complete`}</span><h2>{result === 'won' ? 'Victory!' : result === 'lost' ? 'Nova wins' : 'Perfect draw'}</h2><p>{result === 'won' ? `+${wagerFor(difficulty) * 3} coins · Combo x${combo}` : result === 'lost' ? 'Read the grid and strike back.' : 'No one broke the line this time.'}</p><div className="result-score"><b>{playerRounds}</b><span>You — Nova</span><b>{aiRounds}</b></div><button className="play-button" onClick={startNextRound}>{matchOver ? 'New match' : 'Next round'} <i>›</i></button><button className="text-button" onClick={onHome}>Return to lobby</button></div></div>}
      {paused && <div className="result-layer" role="dialog" aria-modal="true" aria-label="Game paused"><div className="result-card pause-card"><div className="result-icon">Ⅱ</div><span>Match paused</span><h2>Take a breather</h2><p>Your board is safe.</p><button className="play-button" onClick={() => setPaused(false)}>Resume <i>›</i></button><button className="text-button" onClick={onHome}>Quit to lobby</button></div></div>}
    </main>
  );
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  const [sound, setSound] = useState(true); const [effects, setEffects] = useState(true);
  return <div className="result-layer" role="dialog" aria-modal="true" aria-label="Settings"><div className="settings-card"><button className="modal-close" onClick={onClose} aria-label="Close settings">×</button><span>Player settings</span><h2>Game setup</h2><label>Sound effects <button className={sound ? 'toggle active' : 'toggle'} onClick={() => setSound(!sound)}><i /></button></label><label>Extra animations <button className={effects ? 'toggle active' : 'toggle'} onClick={() => setEffects(!effects)}><i /></button></label><small>Tip: press keys 1–9 to play, Esc to pause.</small><button className="play-button" onClick={onClose}>Save settings</button></div></div>;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home'); const [coins, setCoins] = useState(12450); const [gems, setGems] = useState(1250); const [hearts, setHearts] = useState(5);
  const [difficulty, setDifficulty] = useState<GameLevel>('medium'); const [settingsOpen, setSettingsOpen] = useState(false); const [rewardClaimed, setRewardClaimed] = useState(false); const [toast, setToast] = useState('');
  const showToast = useCallback((message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600); }, []);
  const changeCoins = useCallback((delta: number) => setCoins((value) => Math.max(0, value + delta)), []); const changeGems = useCallback((delta: number) => setGems((value) => Math.max(0, value + delta)), []); const loseHeart = useCallback(() => setHearts((value) => Math.max(0, value - 1)), []);
  const startGame = () => { const wager = wagerFor(difficulty); if (hearts <= 0) { showToast('You are out of hearts — refill in 29:35'); return; } if (coins < wager) { showToast(`You need ${wager} coins to enter`); return; } changeCoins(-wager); setScreen('game'); };
  const handleFeature = (id: string) => { if (id === 'rewards') { if (rewardClaimed) { showToast('Come back tomorrow for another reward'); return; } setRewardClaimed(true); changeCoins(500); showToast('Daily reward claimed: +500 coins!'); return; } const copy: Record<string, string> = { leaderboard: 'You are #42 in the Cosmic League', shop: 'A new gem bundle drops tomorrow', missions: 'Win 2 rounds to complete today’s mission' }; showToast(copy[id] ?? 'Coming soon'); };
  const themeStyle = { '--difficulty': LEVEL_CONFIGS[difficulty].color } as CSSProperties;
  return <div className="app" style={themeStyle}>{screen === 'home' ? <HomeScreen coins={coins} gems={gems} hearts={hearts} difficulty={difficulty} rewardClaimed={rewardClaimed} onDifficulty={setDifficulty} onPlay={startGame} onFeature={handleFeature} onSettings={() => setSettingsOpen(true)} onToast={showToast} /> : <GameScreen key={`${difficulty}-${screen}`} coins={coins} gems={gems} hearts={hearts} difficulty={difficulty} onCoins={changeCoins} onGems={changeGems} onHeartLost={loseHeart} onHome={() => setScreen('home')} onSettings={() => setSettingsOpen(true)} onToast={showToast} />}{settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}<div className={`toast ${toast ? 'toast--visible' : ''}`} role="status">{toast}</div></div>;
}
