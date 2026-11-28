import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bot,
  Captions,
  CircleDot,
  Coins,
  Compass,
  Ear,
  Eye,
  Flag,
  Gamepad2,
  Hand,
  Medal,
  Music,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  clearLeaderboardRecords,
  LeaderboardEntry,
  loadTop10Leaderboard,
  saveLeaderboardRecord,
} from '../game/leaderboard';
import { HudState } from '../game/types';
import { Minimap } from './Minimap';

interface GameHudProps {
  hud: HudState;
  muted: boolean;
  bgmMuted: boolean;
  largeText: boolean;
  showTouchControls: boolean;
  victoryDismissed: boolean;
  onStartGame: (easyMode: boolean) => void;
  onToggleEasyMode: () => void;
  onToggleMute: () => void;
  onToggleBgmMute: () => void;
  onToggleLargeText: () => void;
  onToggleTouchControls: () => void;
  onRespawn: () => void;
  onRestart: () => void;
  onDismissAiEyeCard: () => void;
  onDismissAiEarCard: () => void;
  onDismissAiGuideCard: () => void;
  onDismissCraneCard: () => void;
  onToggleCraneMode: () => void;
  onCraneAxis: (axis: 'yaw' | 'shoulder' | 'elbow', dir: -1 | 0 | 1) => void;
  onCraneGripper: () => void;
  onCraneRecord: () => void;
  onCranePlayback: () => void;
  onDismissVictory: () => void;
}

export function formatTimeMs(ms: number): string {
  const totalSeconds = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  const tenths = Math.floor((totalSeconds * 10) % 10);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  bgmMuted,
  largeText,
  showTouchControls,
  victoryDismissed,
  onStartGame,
  onToggleEasyMode,
  onToggleMute,
  onToggleBgmMute,
  onToggleLargeText,
  onToggleTouchControls,
  onRespawn,
  onRestart,
  onDismissAiEyeCard,
  onDismissAiEarCard,
  onDismissAiGuideCard,
  onDismissCraneCard,
  onToggleCraneMode,
  onCraneAxis,
  onCraneGripper,
  onCraneRecord,
  onCranePlayback,
  onDismissVictory,
}) => {
  const [easyDraft, setEasyDraft] = useState(hud.easyMode);
  const [nickname, setNickname] = useState('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    loadTop10Leaderboard(),
  );
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [savedRank, setSavedRank] = useState<number | null>(null);
  const [showStartLeaderboard, setShowStartLeaderboard] = useState(false);

  // Reset saved state whenever a new victory happens or game restarts
  useEffect(() => {
    if (!hud.isVictory) {
      setSavedRecordId(null);
      setSavedRank(null);
    } else {
      setLeaderboard(loadTop10Leaderboard());
    }
  }, [hud.isVictory]);

  const toolsList = [
    { id: 'eye', label: 'AI 눈', got: hud.hasAiEye, Icon: Eye, color: 'text-cyan-300 border-cyan-400/60 bg-cyan-500/15' },
    { id: 'ear', label: 'AI 귀', got: hud.hasAiEar, Icon: Ear, color: 'text-emerald-300 border-emerald-400/60 bg-emerald-500/15' },
    { id: 'guide', label: 'AI 길잡이', got: hud.hasAiGuide, Icon: Compass, color: 'text-sky-300 border-sky-400/60 bg-sky-500/15' },
    { id: 'arm', label: '로봇팔', got: hud.hasRobotArm, Icon: Bot, color: 'text-amber-300 border-amber-400/60 bg-amber-500/15' },
  ];
  const toolsEarnedCount = toolsList.filter((t) => t.got).length;

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedRecordId) return;
    const res = saveLeaderboardRecord({
      nickname,
      elapsedMs: hud.elapsedMs,
      coins: hud.coinsCollected,
      totalCoins: hud.totalCoins,
      toolsCount: toolsEarnedCount,
      easyMode: hud.easyMode,
    });
    setLeaderboard(res.entries);
    setSavedRecordId(res.savedId);
    setSavedRank(res.rank > 0 ? res.rank : null);
  };

  const handleClearLeaderboard = () => {
    setLeaderboard(clearLeaderboardRecords());
    setSavedRecordId(null);
    setSavedRank(null);
  };

  const bannerBg =
    hud.bannerTone === 'gold'
      ? 'bg-yellow-400 text-slate-900 border-white'
      : hud.bannerTone === 'success'
      ? 'bg-emerald-500 text-white border-emerald-200'
      : 'bg-blue-600 text-white border-blue-200';

  const isEyeDanger = hud.obstacleUrgency === 'danger';
  const showEyeEdgeWarning = hud.obstacleWarning !== null && hud.obstacleUrgency !== 'none';

  const showEarEdgeSignal = hud.hasAiEar && hud.inSilentZone && hud.aiEarSignal !== 'none';
  const isEarDanger = hud.aiEarSignal === 'danger';

  const anyModalOpen =
    !hud.hasStarted ||
    hud.showAiEyeCard ||
    hud.showAiEarCard ||
    hud.showAiGuideCard ||
    hud.showCraneCard ||
    (hud.isVictory && !victoryDismissed);

  const bindHoldAxis = (axis: 'yaw' | 'shoulder' | 'elbow', dir: -1 | 1) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onCraneAxis(axis, dir);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onCraneAxis(axis, 0);
    },
    onPointerLeave: () => onCraneAxis(axis, 0),
    onPointerCancel: () => onCraneAxis(axis, 0),
  });

  return (
    <>
      {/* Screen-Edge AI Eye Obstacle Warning Frame */}
      {showEyeEdgeWarning && !anyModalOpen && (
        <div
          aria-live="polite"
          style={{
            boxShadow: isEyeDanger
              ? 'inset 0 0 64px rgba(239, 68, 68, 0.72)'
              : 'inset 0 0 48px rgba(245, 158, 11, 0.55)',
          }}
          className={`pointer-events-none fixed inset-0 z-15 border-[6px] transition-opacity duration-150 ${
            isEyeDanger ? 'border-red-500' : 'border-amber-400'
          }`}
        />
      )}

      {/* Screen-Edge AI Ear Light Signal Frame (Red=Danger, Green=Safe) */}
      {!showEyeEdgeWarning && showEarEdgeSignal && !anyModalOpen && (
        <div
          aria-live="polite"
          style={{
            boxShadow: isEarDanger
              ? 'inset 0 0 60px rgba(239, 68, 68, 0.68)'
              : 'inset 0 0 48px rgba(34, 197, 94, 0.45)',
          }}
          className={`pointer-events-none fixed inset-0 z-15 border-[6px] transition-opacity duration-150 ${
            isEarDanger ? 'border-red-500' : 'border-emerald-400'
          }`}
        />
      )}

      {/* Top Bar HUD (Visible once game starts; no backdrop-blur for smooth Chromebook performance) */}
      {hud.hasStarted && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 px-4 pt-3 sm:px-6 sm:pt-4">
          {/* Left: Game Title, Stage & Equipped AI Tools */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-white/20 bg-slate-900/85 px-3.5 py-2 text-white shadow-md">
            <span className="text-base font-extrabold tracking-tight text-yellow-400 whitespace-nowrap sm:text-lg">
              AI 파워 장애물 달리기
            </span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-sm font-bold text-sky-200 whitespace-nowrap">
              {hud.stageName}
            </span>
            {hud.inSilentZone && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-amber-300 whitespace-nowrap">
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>소리 꺼짐</span>
                </span>
              </>
            )}
            {hud.inRampZone && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-rose-300 whitespace-nowrap">
                  <span>점프 꺼짐</span>
                </span>
              </>
            )}
            {hud.inCraneZone && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-yellow-300 whitespace-nowrap">
                  <Bot className="h-3.5 w-3.5" />
                  <span>
                    다리 블록 {hud.craneBlocksPlaced}/{hud.craneTotalBlocks}
                  </span>
                </span>
              </>
            )}
            {hud.hasAiEye && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-cyan-300 whitespace-nowrap">
                  <Eye className="h-3.5 w-3.5" />
                  <span>AI 눈</span>
                </span>
              </>
            )}
            {hud.hasAiEar && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-emerald-300 whitespace-nowrap">
                  <Ear className="h-3.5 w-3.5" />
                  <span>AI 귀</span>
                </span>
              </>
            )}
            {hud.hasAiGuide && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-sky-300 whitespace-nowrap">
                  <Compass className="h-3.5 w-3.5" />
                  <span>AI 길잡이</span>
                </span>
              </>
            )}
            {hud.hasRobotArm && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="flex items-center gap-1 text-xs font-extrabold text-amber-300 whitespace-nowrap">
                  <Bot className="h-3.5 w-3.5" />
                  <span>로봇팔</span>
                </span>
              </>
            )}
          </div>

          {/* Center/Right: Timer & Coins */}
          <div className="pointer-events-auto flex items-center gap-3.5 rounded-xl border border-white/20 bg-slate-900/85 px-4 py-2 text-white shadow-md">
            <div className="flex items-center gap-2" title="전체 기록 시간">
              <Timer className="h-5 w-5 shrink-0 text-sky-400" />
              <span className="text-base font-extrabold tracking-wide whitespace-nowrap tabular-nums sm:text-lg">
                {formatTimeMs(hud.elapsedMs)}
              </span>
            </div>

            <span className="text-slate-500" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-2" title="모은 코인">
              <Coins className="h-5 w-5 shrink-0 text-yellow-400" />
              <span className="text-base font-extrabold text-yellow-300 whitespace-nowrap tabular-nums sm:text-lg">
                {hud.coinsCollected} / {hud.totalCoins}
              </span>
            </div>
          </div>

          {/* Right: Action & Accessibility Buttons */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleEasyMode}
              title="쉬움 모드 켜기/끄기 (떨어져도 바로 전 발판에서 시작)"
              className={`flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold shadow-md transition-colors whitespace-nowrap sm:text-sm ${
                hud.easyMode
                  ? 'border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'border-white/20 bg-slate-900/85 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span>{hud.easyMode ? '쉬움 켜짐' : '쉬움 모드'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLargeText}
              title="글자 크기 키우기 켜기/끄기"
              className={`flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold shadow-md transition-colors whitespace-nowrap sm:text-sm ${
                largeText
                  ? 'border-yellow-300 bg-yellow-400 text-slate-900 hover:bg-yellow-300'
                  : 'border-white/20 bg-slate-900/85 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Type className="h-4 w-4" />
              <span className="hidden sm:inline">{largeText ? '큰 글씨' : '글자 크기'}</span>
            </button>

            <button
              type="button"
              onClick={onRespawn}
              title="마지막 체크포인트로 이동 (R)"
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-white/20 bg-slate-900/85 px-2.5 py-2 text-xs font-bold text-white shadow-md transition-colors hover:bg-blue-700 whitespace-nowrap sm:text-sm"
            >
              <Flag className="h-4 w-4 text-emerald-400" />
              <span>돌아가기</span>
            </button>

            <button
              type="button"
              onClick={onToggleTouchControls}
              title="태블릿 화면 조이스틱 켜기/끄기"
              className={`flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold shadow-md transition-colors whitespace-nowrap sm:text-sm ${
                showTouchControls
                  ? 'border-yellow-300 bg-blue-600 text-white hover:bg-blue-500'
                  : 'border-white/20 bg-slate-900/85 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Gamepad2 className="h-4 w-4 text-yellow-300" />
              <span className="hidden sm:inline">조이스틱</span>
            </button>

            <button
              type="button"
              onClick={onToggleBgmMute}
              aria-label={bgmMuted ? '배경음악 켜기' : '배경음악 끄기'}
              title={bgmMuted ? '배경음악 켜기' : '배경음악 끄기'}
              className={`flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold shadow-md transition-colors whitespace-nowrap sm:text-sm ${
                bgmMuted || muted
                  ? 'border-white/20 bg-slate-900/85 text-slate-400 hover:bg-slate-800'
                  : 'border-sky-300/60 bg-slate-900/85 text-sky-300 hover:bg-slate-800'
              }`}
            >
              <Music className="h-4 w-4" />
              <span className="hidden sm:inline">{bgmMuted || muted ? '음악 꺼짐' : '배경음악'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '전체 소리 켜기' : '전체 소리 끄기'}
              title={muted ? '전체 소리 켜기' : '전체 소리 끄기'}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/20 bg-slate-900/85 px-2.5 py-2 text-white shadow-md transition-colors hover:bg-slate-800"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-yellow-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              title="처음부터 다시 시작"
              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-white/20 bg-slate-900/85 px-2.5 py-2 text-xs font-bold text-white shadow-md transition-colors hover:bg-slate-800 whitespace-nowrap sm:text-sm"
            >
              <RotateCcw className="h-4 w-4 text-sky-400" />
              <span className="hidden sm:inline">처음부터</span>
            </button>
          </div>
        </header>
      )}

      {/* AI Eye Obstacle Warning Banner */}
      {showEyeEdgeWarning && !anyModalOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center px-4 sm:top-18">
          <div
            className={`flex items-center gap-2 rounded-xl border-2 px-5 py-2.5 text-base font-extrabold shadow-xl sm:text-lg ${
              isEyeDanger
                ? 'border-white bg-red-600 text-white'
                : 'border-white bg-amber-400 text-slate-900'
            }`}
          >
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>AI 눈 알림: {hud.obstacleWarning}</span>
          </div>
        </div>
      )}

      {/* AI Ear Visual Light Signal + Real-time Sound Caption (Stage 2 Quiet Factory) */}
      {!showEyeEdgeWarning && hud.hasAiEar && hud.inSilentZone && !anyModalOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex flex-col items-center gap-2 px-4 sm:top-18">
          <div className="flex items-center gap-3 rounded-xl border-2 border-white/30 bg-slate-900/90 px-4 py-2 text-white shadow-xl">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block h-4 w-4 rounded-full border-2 border-white ${
                  hud.aiEarSignal === 'danger' ? 'bg-red-500' : 'bg-slate-700'
                }`}
              />
              <span
                className={`text-xs font-extrabold ${
                  hud.aiEarSignal === 'danger' ? 'text-red-400' : 'text-slate-400'
                }`}
              >
                빨강=위험
              </span>
            </div>
            <span className="text-slate-500" aria-hidden="true">
              |
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`inline-block h-4 w-4 rounded-full border-2 border-white ${
                  hud.aiEarSignal === 'safe' ? 'bg-emerald-400' : 'bg-slate-700'
                }`}
              />
              <span
                className={`text-xs font-extrabold ${
                  hud.aiEarSignal === 'safe' ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                초록=통과
              </span>
            </div>
          </div>

          {hud.aiEarCaption && (
            <div
              className={`flex items-center gap-2 rounded-xl border-2 px-5 py-2 text-sm font-extrabold shadow-xl sm:text-base ${
                isEarDanger
                  ? 'border-white bg-red-600 text-white'
                  : 'border-white bg-emerald-600 text-white'
              }`}
            >
              <Captions className="h-5 w-5 shrink-0" />
              <span>{hud.aiEarCaption}</span>
            </div>
          )}
        </div>
      )}

      {/* Center Stage / Checkpoint Banner */}
      {!showEyeEdgeWarning && !showEarEdgeSignal && hud.bannerText && !anyModalOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center px-4 sm:top-18">
          <div
            className={`rounded-xl border-2 px-5 py-2 text-center text-sm font-extrabold shadow-lg sm:text-base ${bannerBg}`}
          >
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Course Minimap showing all 5 stages & real-time player location */}
      {hud.hasStarted && !anyModalOpen && <Minimap hud={hud} />}

      {/* Stage 4: Enter Robot Arm Control Mode Button */}
      {hud.inCraneZone && !hud.craneMode && !anyModalOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-14 z-20 flex justify-center px-4">
          <button
            type="button"
            onClick={onToggleCraneMode}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border-2 border-yellow-300 bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-xl transition-colors hover:bg-blue-500 sm:text-base"
          >
            <Bot className="h-5 w-5 text-yellow-300" />
            <span>
              로봇팔 조종하기 [F] ({hud.craneBlocksPlaced}/{hud.craneTotalBlocks})
            </span>
          </button>
        </div>
      )}

      {/* Stage 4: 4-Axis Crane Control Dock + Teach & Playback */}
      {hud.inCraneZone && hud.craneMode && !anyModalOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-3">
          <div className="pointer-events-auto w-full max-w-3xl rounded-2xl border-2 border-sky-400/70 bg-slate-900/95 p-3 text-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <Bot className="h-5 w-5 text-yellow-400" />
                <span className="text-sm font-extrabold text-yellow-300 sm:text-base">
                  로봇팔 조종 모드
                </span>
                <span className="rounded-lg bg-slate-800 px-2.5 py-0.5 text-xs font-extrabold text-cyan-300">
                  놓은 블록: {hud.craneBlocksPlaced} / {hud.craneTotalBlocks}
                </span>
                <span
                  className={`rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${
                    hud.craneHoldingBlock
                      ? 'bg-yellow-400 text-slate-900'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {hud.craneHoldingBlock ? '블록 잡음!' : '집게 비어 있음'}
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleCraneMode}
                className="rounded-xl border border-white/25 bg-slate-800 px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-blue-600 sm:text-sm"
              >
                조종 끝내기 [F]
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <div className="rounded-xl bg-slate-800/90 p-2">
                <div className="mb-1 text-center text-[11px] font-extrabold text-sky-300">
                  받침 회전 (Q / E)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    {...bindHoldAxis('yaw', 1)}
                    className="rounded-lg bg-blue-600 py-1.5 text-xs font-extrabold hover:bg-blue-500 active:bg-yellow-400 active:text-slate-900"
                  >
                    Q ◀
                  </button>
                  <button
                    type="button"
                    {...bindHoldAxis('yaw', -1)}
                    className="rounded-lg bg-blue-600 py-1.5 text-xs font-extrabold hover:bg-blue-500 active:bg-yellow-400 active:text-slate-900"
                  >
                    ▶ E
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-800/90 p-2">
                <div className="mb-1 text-center text-[11px] font-extrabold text-sky-300">
                  어깨 (W / S)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    {...bindHoldAxis('shoulder', 1)}
                    className="rounded-lg bg-blue-600 py-1.5 text-xs font-extrabold hover:bg-blue-500 active:bg-yellow-400 active:text-slate-900"
                  >
                    W ▲
                  </button>
                  <button
                    type="button"
                    {...bindHoldAxis('shoulder', -1)}
                    className="rounded-lg bg-blue-600 py-1.5 text-xs font-extrabold hover:bg-blue-500 active:bg-yellow-400 active:text-slate-900"
                  >
                    ▼ S
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-800/90 p-2">
                <div className="mb-1 text-center text-[11px] font-extrabold text-sky-300">
                  팔꿈치 (A / D)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    {...bindHoldAxis('elbow', -1)}
                    className="rounded-lg bg-blue-600 py-1.5 text-xs font-extrabold hover:bg-blue-500 active:bg-yellow-400 active:text-slate-900"
                  >
                    A 접기
                  </button>
                  <button
                    type="button"
                    {...bindHoldAxis('elbow', 1)}
                    className="rounded-lg bg-blue-600 py-1.5 text-xs font-extrabold hover:bg-blue-500 active:bg-yellow-400 active:text-slate-900"
                  >
                    D 펴기
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onCraneGripper}
                disabled={hud.cranePlayingBack}
                className={`flex flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-xs font-extrabold transition-colors disabled:opacity-50 ${
                  hud.craneHoldingBlock
                    ? 'border-yellow-300 bg-yellow-400 text-slate-900 hover:bg-yellow-300'
                    : 'border-cyan-300 bg-cyan-600 text-white hover:bg-cyan-500'
                }`}
              >
                <Hand className="mb-0.5 h-4 w-4" />
                <span>{hud.craneHoldingBlock ? '놓기 (스페이스)' : '집기 (스페이스)'}</span>
              </button>

              <div className="col-span-2 grid grid-cols-2 gap-1.5 sm:col-span-1 sm:grid-cols-1">
                <button
                  type="button"
                  onClick={onCraneRecord}
                  disabled={hud.cranePlayingBack}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-extrabold transition-colors disabled:opacity-50 ${
                    hud.craneRecording
                      ? 'border-white bg-red-600 text-white hover:bg-red-500'
                      : 'border-amber-300 bg-amber-500 text-slate-900 hover:bg-amber-400'
                  }`}
                >
                  <CircleDot className="h-3.5 w-3.5" />
                  <span>{hud.craneRecording ? '기억 완료' : '동작 기억'}</span>
                </button>
                <button
                  type="button"
                  onClick={onCranePlayback}
                  disabled={!hud.craneHasSavedMotion || hud.cranePlayingBack}
                  className="flex items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-emerald-600 px-2 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-emerald-500 disabled:border-slate-600 disabled:bg-slate-800 disabled:text-slate-400"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{hud.cranePlayingBack ? '재생 중...' : '기억 재생'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom Controls Hint */}
      {hud.hasStarted && !hud.craneMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-10 hidden justify-center md:flex">
          <div className="rounded-lg bg-slate-900/75 px-4 py-1.5 text-xs font-bold text-slate-100">
            이동: W A S D 또는 방향키 · 점프: 스페이스 · 화면 회전: 마우스 드래그 · 체크포인트: R
          </div>
        </div>
      )}

      {/* Start Screen Overlay: Controls Guide, Easy Mode, Font Size & Top 10 Preview */}
      <AnimatePresence>
        {!hud.hasStarted && (
          <motion.div
            key="start-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -6 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="my-auto w-full max-w-xl rounded-3xl border-4 border-yellow-400 bg-slate-900 p-5 text-white shadow-2xl sm:p-6"
            >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-extrabold text-yellow-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>도시 옥상 3D 점프 모험</span>
                </div>
                <h1 className="mt-1.5 text-2xl font-extrabold text-yellow-300 sm:text-3xl">
                  AI 파워 장애물 달리기
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleLargeText}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                    largeText
                      ? 'border-yellow-300 bg-yellow-400 text-slate-900'
                      : 'border-white/25 bg-slate-800 text-slate-100 hover:bg-slate-700'
                  }`}
                >
                  <Type className="h-4 w-4" />
                  <span>{largeText ? '큰 글씨 켜짐' : '글자 크게'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStartLeaderboard((prev) => !prev)}
                  className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-800 px-3 py-2 text-xs font-extrabold text-yellow-300 transition-colors hover:bg-slate-700 sm:text-sm"
                >
                  <Medal className="h-4 w-4" />
                  <span>{showStartLeaderboard ? '안내 보기' : '순위표'}</span>
                </button>
              </div>
            </div>

            {!showStartLeaderboard ? (
              <>
                {/* Controls Guide */}
                <div className="mt-4 rounded-2xl border border-white/15 bg-slate-800/90 p-4">
                  <h2 className="text-sm font-extrabold text-sky-300 sm:text-base">
                    어떻게 움직이나요? (조작법 안내)
                  </h2>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs font-bold text-slate-100 sm:grid-cols-2 sm:text-sm">
                    <div className="rounded-xl bg-slate-900/80 px-3 py-2">
                      <span className="text-yellow-300">이동:</span> W A S D / 방향키 (태블릿은 조이스틱)
                    </div>
                    <div className="rounded-xl bg-slate-900/80 px-3 py-2">
                      <span className="text-yellow-300">점프:</span> 스페이스바 (태블릿은 점프 버튼)
                    </div>
                    <div className="rounded-xl bg-slate-900/80 px-3 py-2">
                      <span className="text-yellow-300">화면 회전:</span> 마우스 드래그 · 휠 확대
                    </div>
                    <div className="rounded-xl bg-slate-900/80 px-3 py-2">
                      <span className="text-yellow-300">로봇팔 / 복귀:</span> F 키(조종) · R 키(체크포인트)
                    </div>
                  </div>
                </div>

                {/* Easy Mode Option */}
                <button
                  type="button"
                  onClick={() => setEasyDraft((prev) => !prev)}
                  className={`mt-3 flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left transition-colors ${
                    easyDraft
                      ? 'border-emerald-400 bg-emerald-950/60'
                      : 'border-white/20 bg-slate-800/80 hover:border-sky-400/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        easyDraft ? 'bg-emerald-400 text-slate-900' : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-white sm:text-base">
                        쉬움 모드 {easyDraft ? '(켜짐)' : '(꺼짐)'}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-slate-300 sm:text-sm">
                        낙하해도 체크포인트로 멀리 돌아가지 않고, 떨어지기 직전 발판 자리에서 바로 다시 시작해요!
                      </p>
                    </div>
                  </div>
                  <div
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                      easyDraft ? 'bg-emerald-400 text-slate-900' : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {easyDraft ? '켜짐' : '켜기'}
                  </div>
                </button>
              </>
            ) : (
              <div className="mt-4 rounded-2xl border border-white/15 bg-slate-800/90 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-yellow-300 sm:text-base">
                    이 기기 최고 기록 TOP 10
                  </h2>
                  {leaderboard.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearLeaderboard}
                      className="text-xs font-bold text-slate-400 hover:text-rose-300"
                    >
                      기록 지우기
                    </button>
                  )}
                </div>
                {leaderboard.length === 0 ? (
                  <p className="py-6 text-center text-sm font-medium text-slate-300">
                    아직 저장된 기록이 없어요! 첫 번째 주인공이 되어 보세요!
                  </p>
                ) : (
                  <div className="mt-2.5 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                    {leaderboard.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl bg-slate-900/85 px-3 py-2 text-xs font-bold sm:text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 text-center font-extrabold text-yellow-300">
                            #{idx + 1}
                          </span>
                          <span className="text-white">{item.nickname}</span>
                          {item.easyMode && (
                            <span className="rounded bg-emerald-600/80 px-1.5 py-0.5 text-[10px] text-white">
                              쉬움
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="text-yellow-300">{item.coins}코인</span>
                          <span className="text-sky-300">{formatTimeMs(item.elapsedMs)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onStartGame(easyDraft)}
              className="mt-5 w-full rounded-2xl bg-yellow-400 px-6 py-3.5 text-lg font-extrabold text-slate-900 shadow-lg transition-colors hover:bg-yellow-300"
            >
              게임 시작하기!
            </button>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 1 Clear: AI Eye Education Card Modal */}
      <AnimatePresence>
        {hud.showAiEyeCard && (
          <motion.div
            key="eye-card-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full max-w-md rounded-2xl border-4 border-cyan-400 bg-slate-900 p-6 text-center text-white shadow-2xl"
            >
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-400 text-slate-900">
              <Eye className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-extrabold text-yellow-300">
              안개 숲 통과! &lsquo;AI 눈&rsquo;을 배웠어요
            </h2>
            <div className="mt-4 rounded-xl border border-white/15 bg-slate-800 p-4 text-left text-base leading-relaxed font-medium text-slate-100">
              <p>
                <strong className="font-extrabold text-cyan-300">AI 눈</strong>은 카메라로
                사물을 알아보는 기술이에요.
              </p>
              <p className="mt-2">
                앞이 잘 보이지 않는 안개 속에서도 장애물을 미리 찾아 알려 주기 때문에,
                <strong className="font-extrabold text-yellow-300">
                  {' '}
                  시각장애인의 길 안내 앱
                </strong>
                이나 자율주행 자동차에도 쓰여요!
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissAiEyeCard}
              className="mt-5 w-full rounded-xl bg-yellow-400 px-5 py-3 text-base font-extrabold text-slate-900 transition-colors hover:bg-yellow-300"
            >
              다음 스테이지로 출발!
            </button>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 2 Clear: AI Ear Education Card Modal */}
      <AnimatePresence>
        {hud.showAiEarCard && (
          <motion.div
            key="ear-card-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full max-w-md rounded-2xl border-4 border-emerald-400 bg-slate-900 p-6 text-center text-white shadow-2xl"
            >
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400 text-slate-900">
              <Ear className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-extrabold text-yellow-300">
              조용한 공장 통과! &lsquo;AI 귀&rsquo;를 배웠어요
            </h2>
            <div className="mt-4 rounded-xl border border-white/15 bg-slate-800 p-4 text-left text-base leading-relaxed font-medium text-slate-100">
              <p>
                <strong className="font-extrabold text-emerald-300">AI 귀</strong>는 소리를
                알아듣고 글자나 빛으로 바꿔줘요.
              </p>
              <p className="mt-2">
                소리가 들리지 않는 상황에서도 위험한 소리를 눈으로 바로 확인할 수 있어서,
                <strong className="font-extrabold text-yellow-300">
                  {' '}
                  청각장애인을 위한 실시간 자막
                </strong>
                이나 알림 서비스에 쓰여요!
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissAiEarCard}
              className="mt-5 w-full rounded-xl bg-yellow-400 px-5 py-3 text-base font-extrabold text-slate-900 transition-colors hover:bg-yellow-300"
            >
              다음 스테이지로 출발!
            </button>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 3 Clear: AI Guide Education Card Modal */}
      <AnimatePresence>
        {hud.showAiGuideCard && (
          <motion.div
            key="guide-card-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full max-w-md rounded-2xl border-4 border-sky-400 bg-slate-900 p-6 text-center text-white shadow-2xl"
            >
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-400 text-slate-900">
              <Compass className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-extrabold text-yellow-300">
              경사로 도시 통과! &lsquo;AI 길잡이&rsquo;를 배웠어요
            </h2>
            <div className="mt-4 rounded-xl border border-white/15 bg-slate-800 p-4 text-left text-base leading-relaxed font-medium text-slate-100">
              <p>
                <strong className="font-extrabold text-sky-300">AI 길잡이</strong>는 휠체어로 갈 수
                있는 길을 찾아줘요.
              </p>
              <p className="mt-2">
                계단 앞에서는 멈출 수밖에 없지만, 경사로와 엘리베이터가 있으면 누구나 함께 이동할 수
                있어요.{' '}
                <strong className="font-extrabold text-yellow-300">
                  장벽은 사람이 아니라 도시에 있어요!
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissAiGuideCard}
              className="mt-5 w-full rounded-xl bg-yellow-400 px-5 py-3 text-base font-extrabold text-slate-900 transition-colors hover:bg-yellow-300"
            >
              다음 스테이지로 출발!
            </button>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 4 Clear: Robot Arm Education Card Modal */}
      <AnimatePresence>
        {hud.showCraneCard && (
          <motion.div
            key="crane-card-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="w-full max-w-md rounded-2xl border-4 border-amber-400 bg-slate-900 p-6 text-center text-white shadow-2xl"
            >
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400 text-slate-900">
              <Bot className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-extrabold text-yellow-300">
              로봇팔 다리 완성! 로봇팔을 배웠어요
            </h2>
            <div className="mt-4 rounded-xl border border-white/15 bg-slate-800 p-4 text-left text-base leading-relaxed font-medium text-slate-100">
              <p>
                <strong className="font-extrabold text-amber-300">로봇팔</strong>은 식사 보조처럼
                손이 불편한 사람의 일상을 도울 수 있어요.
              </p>
              <p className="mt-2">
                사람이 한 번 알려 준 움직임을{' '}
                <strong className="font-extrabold text-yellow-300">동작 기억</strong>으로 저장해
                두면, 로봇팔이 같은 일을 안전하고 정확하게 다시 해낼 수 있답니다!
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissCraneCard}
              className="mt-5 w-full rounded-xl bg-yellow-400 px-5 py-3 text-base font-extrabold text-slate-900 transition-colors hover:bg-yellow-300"
            >
              마지막 스테이지로 출발!
            </button>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Victory Result Screen: Fireworks, Time, Coins, 4 AI Tools & Local TOP 10 Leaderboard */}
      <AnimatePresence>
        {hud.isVictory && !victoryDismissed && (
          <motion.div
            key="victory-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="my-auto w-full max-w-lg rounded-3xl border-4 border-yellow-400 bg-slate-900 p-5 text-center text-white shadow-2xl sm:p-6"
            >
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-400 text-slate-900">
              <Trophy className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-yellow-300">
              결승선 통과! 축하해요!
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-sky-200 sm:text-sm">
              하늘 위 폭죽이 터지고 있어요! 오늘의 도전을 확인해 보세요.
            </p>

            {/* Time & Coins Summary */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-800 p-3.5">
              <div>
                <div className="text-xs font-bold text-slate-400">총 기록 시간</div>
                <div className="mt-0.5 text-2xl font-extrabold text-white tabular-nums">
                  {formatTimeMs(hud.elapsedMs)}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-400">모은 코인</div>
                <div className="mt-0.5 text-2xl font-extrabold text-yellow-400 tabular-nums">
                  {hud.coinsCollected} / {hud.totalCoins}
                </div>
              </div>
            </div>

            {/* 4 AI Tools Earned */}
            <div className="mt-3 rounded-2xl border border-white/15 bg-slate-800/85 p-3">
              <div className="text-xs font-extrabold text-sky-200 sm:text-sm">
                얻은 AI 도구 ({toolsEarnedCount} / 4)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {toolsList.map(({ id, label, got, Icon, color }) => (
                  <div
                    key={id}
                    className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-xs font-extrabold ${
                      got
                        ? color
                        : 'border-slate-700 bg-slate-900/60 text-slate-500'
                    }`}
                  >
                    <Icon className="mb-1 h-4 w-4" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Device TOP 10 Leaderboard (Nickname only, No real names) */}
            <div className="mt-3 rounded-2xl border border-white/15 bg-slate-800/90 p-3.5 text-left">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-yellow-300 sm:text-sm">
                  <Medal className="h-4 w-4" />
                  <span>이 기기 최고 기록 TOP 10</span>
                </span>
                {leaderboard.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearLeaderboard}
                    className="text-[11px] font-bold text-slate-400 hover:text-rose-300"
                  >
                    순위 초기화
                  </button>
                )}
              </div>

              {!savedRecordId ? (
                <form onSubmit={handleSaveScore} className="mt-2.5">
                  <p className="mb-1.5 text-xs font-bold text-amber-300">
                    ※ 실명(본명) 금지! 멋진 별명이나 닉네임만 입력해 주세요.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={12}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="예: 번개닌자 (닉네임만 입력)"
                      className="min-w-0 flex-1 rounded-xl border border-white/25 bg-slate-900 px-3 py-2 text-sm font-bold text-white placeholder:text-slate-500 focus:border-yellow-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-400 sm:text-sm"
                    >
                      기록 저장
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-2 rounded-xl bg-emerald-950/70 px-3 py-2 text-xs font-extrabold text-emerald-300 sm:text-sm">
                  {savedRank
                    ? `저장 완료! 이 기기에서 ${savedRank}위에 올랐어요!`
                    : '기록이 저장되었어요!'}
                </div>
              )}

              <div className="mt-2.5 max-h-36 space-y-1 overflow-y-auto pr-1">
                {leaderboard.length === 0 ? (
                  <p className="py-2 text-center text-xs font-medium text-slate-400">
                    첫 기록을 저장해 TOP 10 순위표를 채워 보세요!
                  </p>
                ) : (
                  leaderboard.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        item.id === savedRecordId
                          ? 'border border-yellow-300 bg-blue-800/80 text-white'
                          : 'bg-slate-900/80 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 text-center font-extrabold text-yellow-300">
                          {idx + 1}
                        </span>
                        <span className="truncate">{item.nickname}</span>
                        {item.easyMode && (
                          <span className="shrink-0 rounded bg-emerald-600/80 px-1.5 py-0.5 text-[10px] text-white">
                            쉬움
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
                        <span className="text-yellow-300">{item.coins}코인</span>
                        <span className="text-sky-300">{formatTimeMs(item.elapsedMs)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={onRestart}
                className="flex-1 rounded-xl bg-yellow-400 px-4 py-3 text-base font-extrabold text-slate-900 transition-colors hover:bg-yellow-300"
              >
                다시 도전하기
              </button>
              <button
                type="button"
                onClick={onDismissVictory}
                className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-blue-500"
              >
                폭죽 계속 구경하기
              </button>
            </div>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Stage & Respawn Smooth Fade-Out / Fade-In Transition Curtain */}
      {hud.transitionPhase !== 'idle' && (
        <motion.div
          key={hud.transitionKey}
          initial={{ opacity: hud.transitionPhase === 'fade-in' ? 1 : 0 }}
          animate={{ opacity: hud.transitionPhase === 'fade-out' ? 1 : 0 }}
          transition={{
            duration: Math.max(0.14, hud.transitionDurationMs / 1000),
            ease: hud.transitionPhase === 'fade-out' ? 'easeIn' : 'easeOut',
          }}
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-slate-950"
        >
          {hud.transitionTitle && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{
                opacity: 1,
                scale: hud.transitionPhase === 'fade-out' ? 1 : 1.03,
              }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="mx-4 rounded-2xl border-2 border-yellow-400/70 bg-slate-900/95 px-7 py-4 text-center shadow-2xl"
            >
              <div className="text-[11px] font-extrabold tracking-widest text-sky-300">
                스테이지 이동
              </div>
              <div className="mt-1 text-2xl font-extrabold text-yellow-300 sm:text-3xl">
                {hud.transitionTitle}
              </div>
              {hud.transitionSubtitle && (
                <p className="mt-1.5 text-xs font-bold text-slate-200 sm:text-sm">
                  {hud.transitionSubtitle}
                </p>
              )}
            </motion.div>
          )}
        </motion.div>
      )}
    </>
  );
};
