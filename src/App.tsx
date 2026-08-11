import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CellValue, GameLevel } from './types/game.types';
import { checkWinner, getBestAIMove, isDraw } from './utils/gameLogic';
import './App.css';

type Screen = 'home' | 'game';
type Result = 'playing' | 'won' | 'lost' | 'draw';

const difficulty: GameLevel = 'medium';
const ENTRY_FEE = 100;

interface ShellButtonProps {
  label: string;
  className: string;
  onClick: () => void;
}

function ShellButton({ label, className, onClick }: ShellButtonProps) {
  return <button className={`shell-hotspot ${className}`} onClick={onClick} aria-label={label} />;
}

function ArcadeFx({ variant }: { variant: 'home' | 'game' }) {
  return (
    <div className={`arcade-fx arcade-fx--${variant}`} aria-hidden="true">
      <div className="energy-sweep" />
      <div className="particle-field">
        {Array.from({ length: 12 }, (_, index) => <i key={index} />)}
      </div>
    </div>
  );
}

interface HomeProps {
  onPlay: () => void;
  onSettings: () => void;
  onFeature: (name: string) => void;
}

function Home({ onPlay, onSettings, onFeature }: HomeProps) {
  return (
    <main className="screen-stage screen-stage--home" aria-label="Tic Tac Toe home">
      <div className="reference-shell home-shell">
        <ArcadeFx variant="home" />
        <ShellButton label="Open settings" className="home-settings" onClick={onSettings} />
        <ShellButton label="Play classic against Nova AI" className="home-play" onClick={onPlay} />
        <ShellButton label="Classic mode" className="mode-classic" onClick={onPlay} />
        <ShellButton label="Online mode coming soon" className="mode-online" onClick={() => onFeature('Online mode is coming soon')} />
        <ShellButton label="Tournament coming soon" className="mode-tournament" onClick={() => onFeature('Tournament mode is coming soon')} />
        <ShellButton label="Daily challenge coming soon" className="mode-daily" onClick={() => onFeature('Daily challenges are coming soon')} />
        <ShellButton label="Collect daily reward" className="feature-reward" onClick={() => onFeature('reward')} />
        <ShellButton label="Open leaderboard" className="feature-leaderboard" onClick={() => onFeature('You are number 42 this season')} />
        <ShellButton label="Open shop" className="feature-shop" onClick={() => onFeature('New shop bundles arrive tomorrow')} />
        <ShellButton label="Open missions" className="feature-missions" onClick={() => onFeature('Win three rounds to complete today’s mission')} />
        <ShellButton label="Join Summer Showdown" className="home-event" onClick={() => onFeature('Summer Showdown begins this weekend')} />
        <ShellButton label="Home" className="nav-home" onClick={() => undefined} />
        <ShellButton label="Play" className="nav-play" onClick={onPlay} />
        <ShellButton label="Trophy" className="nav-trophy" onClick={() => onFeature('You are number 42 this season')} />
        <ShellButton label="Shop" className="nav-shop" onClick={() => onFeature('New shop bundles arrive tomorrow')} />
        <ShellButton label="Profile" className="nav-profile" onClick={() => onFeature('GameMaster · Level 25')} />
      </div>
    </main>
  );
}

interface GameProps {
  coins: number;
  gems: number;
  onCoins: (delta: number) => void;
  onGems: (delta: number) => void;
  onLoseHeart: () => void;
  onHome: () => void;
  onSettings: () => void;
  onToast: (message: string) => void;
}

function Game({ coins, gems, onCoins, onGems, onLoseHeart, onHome, onSettings, onToast }: GameProps) {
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
  const aiThinking = turn === 'X' && result === 'playing';
  const matchOver = playerRounds >= 3 || aiRounds >= 3;

  const settleBoard = useCallback((next: CellValue[]) => {
    const outcome = checkWinner(next);
    if (outcome.winner) {
      setWinningLine(outcome.line);
      if (outcome.winner === 'O') {
        setResult('won');
        setPlayerRounds((value) => value + 1);
        setCombo((value) => Math.min(9, value + 1));
        onCoins(300);
      } else {
        setResult('lost');
        setAiRounds((value) => value + 1);
        setCombo(1);
        onLoseHeart();
      }
      return true;
    }
    if (isDraw(next)) {
      setResult('draw');
      setCombo(1);
      return true;
    }
    return false;
  }, [onCoins, onLoseHeart]);

  const placePlayerMark = useCallback((index: number) => {
    if (turn !== 'O' || result !== 'playing' || board[index]) return;
    const next = [...board] as CellValue[];
    next[index] = 'O';
    setHistory((items) => [...items, board]);
    setBoard(next);
    setHintIndex(null);
    if (!settleBoard(next)) setTurn('X');
  }, [board, result, settleBoard, turn]);

  useEffect(() => {
    if (turn !== 'X' || result !== 'playing' || paused) return;
    const timer = window.setTimeout(() => {
      const virtualBoard = board.map((cell) => cell === 'X' ? 'O' : cell === 'O' ? 'X' : null) as CellValue[];
      const index = getBestAIMove(virtualBoard, difficulty);
      if (index < 0) return;
      const next = [...board] as CellValue[];
      next[index] = 'X';
      setBoard(next);
      if (!settleBoard(next)) setTurn('O');
    }, 620);
    return () => window.clearTimeout(timer);
  }, [board, paused, result, settleBoard, turn]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPaused((value) => !value);
      const index = Number(event.key) - 1;
      if (index >= 0 && index < 9) placePlayerMark(index);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [placePlayerMark]);

  const buyCoins = (price: number, action: () => void) => {
    if (coins < price) { onToast('Not enough coins'); return; }
    onCoins(-price);
    action();
  };

  const undo = () => {
    if (!history.length || result !== 'playing') { onToast('Make a move first'); return; }
    buyCoins(100, () => {
      setBoard(history[history.length - 1]);
      setHistory((items) => items.slice(0, -1));
      setTurn('O');
      setHintIndex(null);
    });
  };

  const hint = () => {
    if (turn !== 'O' || result !== 'playing') { onToast('Wait for your turn'); return; }
    if (hintIndex !== null) { onToast('Play the glowing cell'); return; }
    const index = [4, 0, 2, 6, 8, 1, 3, 5, 7].find((cell) => !board[cell]);
    if (index !== undefined) buyCoins(100, () => setHintIndex(index));
  };

  const powerMark = () => {
    if (turn !== 'O' || result !== 'playing') { onToast('Wait for your turn'); return; }
    if (gems < 75) { onToast('You need 75 gems'); return; }
    const index = [4, 0, 2, 6, 8, 1, 3, 5, 7].find((cell) => !board[cell]);
    if (index === undefined) return;
    onGems(-75);
    placePlayerMark(index);
  };

  const shuffle = () => {
    if (turn !== 'O' || result !== 'playing' || moves < 2) { onToast('Shuffle unlocks after two moves'); return; }
    buyCoins(100, () => {
      const filled = board.filter(Boolean);
      const slots = Array.from({ length: 9 }, (_, index) => index).sort(() => Math.random() - .5);
      const next: CellValue[] = Array(9).fill(null);
      filled.forEach((mark, index) => { next[slots[index]] = mark; });
      setHistory((items) => [...items, board]);
      setBoard(next);
      setHintIndex(null);
      settleBoard(next);
    });
  };

  const nextRound = () => {
    const finished = playerRounds >= 3 || aiRounds >= 3;
    setBoard(Array(9).fill(null));
    setHistory([]);
    setWinningLine(null);
    setHintIndex(null);
    setResult('playing');
    setTurn('O');
    if (finished) {
      setPlayerRounds(0);
      setAiRounds(0);
      setRound(1);
    } else setRound((value) => value + 1);
  };

  const winClass = useMemo(() => {
    if (!winningLine) return '';
    const lines = ['0-1-2', '3-4-5', '6-7-8', '0-3-6', '1-4-7', '2-5-8', '0-4-8', '2-4-6'];
    return `live-win-${lines.indexOf(winningLine.join('-'))}`;
  }, [winningLine]);

  return (
    <main className="screen-stage screen-stage--game" aria-label="Tic Tac Toe match">
      <div className={`reference-shell game-shell game-shell--${result} ${aiThinking ? 'game-shell--thinking' : ''}`}>
        <ArcadeFx variant="game" />
        <ShellButton label="Return home" className="game-home" onClick={onHome} />
        <ShellButton label="Open settings" className="game-settings" onClick={onSettings} />

        <div className={`live-turn ${aiThinking ? 'live-turn--thinking' : ''}`}>
          <span className={`live-mini-mark ${aiThinking ? 'mark-x' : 'mark-o'}`}>{aiThinking ? 'X' : 'O'}</span>
          <strong>{aiThinking ? 'Nova is thinking' : 'Your turn'}</strong>
        </div>
        <div className="live-metric live-moves"><small>Moves</small><strong>{moves} / 9</strong></div>
        <div className="live-metric live-combo"><small>Combo</small><strong>x{combo}</strong></div>

        <div className={`live-board ${aiThinking ? 'live-board--thinking' : ''} ${winningLine ? 'live-board--winner' : ''}`} aria-label="Playable tic-tac-toe board">
          {board.map((cell, index) => (
            <button
              key={index}
              className={`live-cell live-cell-${index} ${hintIndex === index ? 'live-cell--hint' : ''}`}
              onClick={() => placePlayerMark(index)}
              disabled={Boolean(cell) || turn !== 'O' || result !== 'playing'}
              aria-label={cell ? `Cell ${index + 1}: ${cell}` : `Place O in cell ${index + 1}`}
            >
              {cell && <span className={`live-mark mark-${cell.toLowerCase()}`}>{cell}</span>}
              {!cell && hintIndex === index && <span className="hint-star">✦</span>}
            </button>
          ))}
          {winningLine && <span className={`live-win-line ${winClass}`} />}
        </div>

        <div className="live-round"><span>Round</span><strong>{Math.min(round, 3)} / 3</strong></div>
        <ShellButton label="Undo for 100 coins" className="boost-undo" onClick={undo} />
        <ShellButton label="Hint for 100 coins" className="boost-hint" onClick={hint} />
        <ShellButton label="Power Mark for 75 gems" className="boost-power" onClick={powerMark} />
        <ShellButton label="Shuffle for 100 coins" className="boost-shuffle" onClick={shuffle} />

        <div className="live-score"><span><b className="mark-x">X</b>{aiRounds}</span><i /><span><b className="mark-o">O</b>{playerRounds}</span></div>
        <ShellButton label="Pause" className="game-pause" onClick={() => setPaused(true)} />
      </div>

      {result !== 'playing' && (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Round result">
          <div className={`arcade-modal arcade-modal--${result}`}>
            <div className="modal-trophy">{result === 'won' ? '♛' : result === 'lost' ? 'X' : 'O'}</div>
            <span>{matchOver ? 'Match complete' : `Round ${round} complete`}</span>
            <h2>{result === 'won' ? 'Victory!' : result === 'lost' ? 'Nova wins' : 'Draw!'}</h2>
            <p>{result === 'won' ? '+300 coins' : result === 'lost' ? 'Strike back next round.' : 'A perfect stalemate.'}</p>
            <div className="modal-score"><b>{playerRounds}</b><span>You — Nova</span><b>{aiRounds}</b></div>
            <button className="gold-button" onClick={nextRound}>{matchOver ? 'New match' : 'Next round'}</button>
            <button className="modal-link" onClick={onHome}>Return to lobby</button>
          </div>
        </div>
      )}

      {paused && (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Game paused">
          <div className="arcade-modal"><div className="modal-trophy pause-symbol">Ⅱ</div><span>Match paused</span><h2>Take a break</h2><p>Your board is safe.</p><button className="gold-button" onClick={() => setPaused(false)}>Resume</button><button className="modal-link" onClick={onHome}>Quit to lobby</button></div>
        </div>
      )}
    </main>
  );
}

function Settings({ onClose }: { onClose: () => void }) {
  const [sound, setSound] = useState(true);
  const [effects, setEffects] = useState(true);
  return (
    <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Settings">
      <div className="arcade-modal settings-modal">
        <button className="modal-x" onClick={onClose} aria-label="Close settings">×</button>
        <span>Player settings</span><h2>Game setup</h2>
        <label>Sound effects <button className={`switch ${sound ? 'active' : ''}`} onClick={() => setSound(!sound)}><i /></button></label>
        <label>Extra animations <button className={`switch ${effects ? 'active' : ''}`} onClick={() => setEffects(!effects)}><i /></button></label>
        <small>Keyboard: keys 1–9 play a cell · Esc pauses.</small>
        <button className="gold-button" onClick={onClose}>Save</button>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [coins, setCoins] = useState(12450);
  const [gems, setGems] = useState(1250);
  const [hearts, setHearts] = useState(5);
  const [settings, setSettings] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }, []);

  const changeCoins = useCallback((delta: number) => setCoins((value) => Math.max(0, value + delta)), []);
  const changeGems = useCallback((delta: number) => setGems((value) => Math.max(0, value + delta)), []);
  const loseHeart = useCallback(() => setHearts((value) => Math.max(0, value - 1)), []);

  const startGame = () => {
    if (hearts <= 0) { showToast('Hearts refill in 29:35'); return; }
    if (coins < ENTRY_FEE) { showToast('You need 100 coins'); return; }
    changeCoins(-ENTRY_FEE);
    setScreen('game');
  };

  const handleFeature = (message: string) => {
    if (message === 'reward') {
      if (rewardClaimed) { showToast('Come back tomorrow'); return; }
      setRewardClaimed(true);
      changeCoins(500);
      showToast('Daily reward: +500 coins');
      return;
    }
    showToast(message);
  };

  return (
    <div className="app">
      {screen === 'home'
        ? <Home onPlay={startGame} onSettings={() => setSettings(true)} onFeature={handleFeature} />
        : <Game key={screen} coins={coins} gems={gems} onCoins={changeCoins} onGems={changeGems} onLoseHeart={loseHeart} onHome={() => setScreen('home')} onSettings={() => setSettings(true)} onToast={showToast} />}
      {settings && <Settings onClose={() => setSettings(false)} />}
      <div className={`toast ${toast ? 'toast--visible' : ''}`} role="status">{toast}</div>
    </div>
  );
}
