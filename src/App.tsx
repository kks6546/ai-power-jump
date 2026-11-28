import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { TouchControls } from './components/TouchControls';
import { ObbyEngine } from './game/ObbyEngine';
import { sound } from './game/sound';
import { HudState } from './game/types';

const INITIAL_HUD: HudState = {
  hasStarted: false,
  easyMode: false,
  elapsedMs: 0,
  coinsCollected: 0,
  totalCoins: 32,
  stageName: '시작 섬',
  checkpointIndex: 0,
  totalCheckpoints: 5,
  bannerText: '점프를 연습하고 스테이지 1 포털로 들어가요!',
  bannerTone: 'info',
  hasAiEye: false,
  hasAiEar: false,
  hasAiGuide: false,
  hasRobotArm: false,
  inFogZone: false,
  inSilentZone: false,
  inRampZone: false,
  inCraneZone: false,
  craneMode: false,
  craneBlocksPlaced: 0,
  craneTotalBlocks: 3,
  craneHoldingBlock: false,
  craneRecording: false,
  craneHasSavedMotion: false,
  cranePlayingBack: false,
  obstacleWarning: null,
  obstacleUrgency: 'none',
  aiEarSignal: 'none',
  aiEarCaption: null,
  showAiEyeCard: false,
  showAiEarCard: false,
  showAiGuideCard: false,
  showCraneCard: false,
  isVictory: false,
  falls: 0,
  playerX: 0,
  playerZ: 4.0,
  playerYaw: Math.PI,
  transitionPhase: 'idle',
  transitionDurationMs: 450,
  transitionTitle: null,
  transitionSubtitle: null,
  transitionKey: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ObbyEngine | null>(null);

  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [victoryDismissed, setVictoryDismissed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Show touch joystick & jump button by default on touch/tablet devices or smaller screens,
  // and allow toggling anytime from the HUD button.
  const [showTouchControls, setShowTouchControls] = useState(() => {
    if (typeof window === 'undefined') return true;
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return hasTouch || window.innerWidth <= 1180;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largeText);
    return () => {
      document.documentElement.classList.remove('large-text');
    };
  }, [largeText]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new ObbyEngine(container, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onWebGLContextLost: () => setContextLost(true),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystick(x, y);
  }, []);

  const handleJumpPress = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleStartGame = useCallback((easyMode: boolean) => {
    setVictoryDismissed(false);
    engineRef.current?.startGame(easyMode);
  }, []);

  const handleToggleEasyMode = useCallback(() => {
    setHud((prev) => {
      const next = !prev.easyMode;
      engineRef.current?.setEasyMode(next);
      return { ...prev, easyMode: next };
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleBgmMute = useCallback(() => {
    setBgmMuted((prev) => {
      const next = !prev;
      sound.setBgmMuted(next);
      return next;
    });
  }, []);

  const handleToggleLargeText = useCallback(() => {
    setLargeText((prev) => !prev);
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    setShowTouchControls((prev) => !prev);
  }, []);

  const handleRespawn = useCallback(() => {
    engineRef.current?.respawnAtCheckpoint(false);
  }, []);

  const handleRestart = useCallback(() => {
    setVictoryDismissed(false);
    engineRef.current?.restartGame();
  }, []);

  const handleDismissAiEyeCard = useCallback(() => {
    engineRef.current?.dismissAiEyeCard();
  }, []);

  const handleDismissAiEarCard = useCallback(() => {
    engineRef.current?.dismissAiEarCard();
  }, []);

  const handleDismissAiGuideCard = useCallback(() => {
    engineRef.current?.dismissAiGuideCard();
  }, []);

  const handleDismissCraneCard = useCallback(() => {
    engineRef.current?.dismissCraneCard();
  }, []);

  const handleToggleCraneMode = useCallback(() => {
    engineRef.current?.toggleCraneMode();
  }, []);

  const handleCraneAxis = useCallback((axis: 'yaw' | 'shoulder' | 'elbow', dir: -1 | 0 | 1) => {
    engineRef.current?.setCraneAxisInput(axis, dir);
  }, []);

  const handleCraneGripper = useCallback(() => {
    engineRef.current?.toggleCraneGripper();
  }, []);

  const handleCraneRecord = useCallback(() => {
    engineRef.current?.toggleCraneTeachRecord();
  }, []);

  const handleCranePlayback = useCallback(() => {
    engineRef.current?.playCraneSavedMotion();
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-300">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Korean HUD Overlay */}
      <GameHud
        hud={hud}
        muted={muted}
        bgmMuted={bgmMuted}
        largeText={largeText}
        showTouchControls={showTouchControls}
        victoryDismissed={victoryDismissed}
        onStartGame={handleStartGame}
        onToggleEasyMode={handleToggleEasyMode}
        onToggleMute={handleToggleMute}
        onToggleBgmMute={handleToggleBgmMute}
        onToggleLargeText={handleToggleLargeText}
        onToggleTouchControls={handleToggleTouchControls}
        onRespawn={handleRespawn}
        onRestart={handleRestart}
        onDismissAiEyeCard={handleDismissAiEyeCard}
        onDismissAiEarCard={handleDismissAiEarCard}
        onDismissAiGuideCard={handleDismissAiGuideCard}
        onDismissCraneCard={handleDismissCraneCard}
        onToggleCraneMode={handleToggleCraneMode}
        onCraneAxis={handleCraneAxis}
        onCraneGripper={handleCraneGripper}
        onCraneRecord={handleCraneRecord}
        onCranePlayback={handleCranePlayback}
        onDismissVictory={() => setVictoryDismissed(true)}
      />

      {/* Tablet / Touch Virtual Joystick & Jump Button */}
      {hud.hasStarted && showTouchControls && !hud.craneMode && !contextLost && (
        <TouchControls
          onJoystickMove={handleJoystickMove}
          onJumpPress={handleJumpPress}
          jumpDisabled={hud.inRampZone}
        />
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-sky-900/90 p-6 text-center text-white">
          <div className="max-w-sm rounded-2xl border-2 border-yellow-400 bg-slate-900 p-6">
            <h2 className="text-xl font-extrabold text-yellow-300">
              화면을 다시 불러와야 해요
            </h2>
            <p className="mt-2 text-sm text-slate-200">
              그래픽 장치가 잠깐 멈췄어요. 아래 버튼을 눌러 다시 시작해 주세요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-extrabold text-slate-900 hover:bg-yellow-300"
            >
              새로고침 하기
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
