import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';
import { HudState } from '../game/types';

interface MinimapProps {
  hud: HudState;
}

const COURSE_CENTER_X = 52;
const SCALE_X = 3.5;

const MIN_Z = -290;
const MAX_Z = 9;
const TOP_PAD = 16;
const BOTTOM_PAD = 254;

function mapX(worldX: number): number {
  return COURSE_CENTER_X + worldX * SCALE_X;
}

function mapY(worldZ: number): number {
  const t = (worldZ - MIN_Z) / (MAX_Z - MIN_Z);
  return TOP_PAD + t * (BOTTOM_PAD - TOP_PAD);
}

function mapRect(cx: number, cz: number, w: number, d: number) {
  const pw = Math.max(3, w * SCALE_X);
  const ph = Math.max(2.5, (d / (MAX_Z - MIN_Z)) * (BOTTOM_PAD - TOP_PAD));
  return {
    x: mapX(cx) - pw * 0.5,
    y: mapY(cz) - ph * 0.5,
    width: pw,
    height: ph,
  };
}

interface StageMarker {
  index: number;
  badge: string;
  label: string;
  z: number;
}

const STAGE_MARKERS: StageMarker[] = [
  { index: 0, badge: '출발', label: '시작 섬', z: 0 },
  { index: 1, badge: '1', label: '안개 숲', z: -24 },
  { index: 2, badge: '2', label: '조용한 공장', z: -72 },
  { index: 3, badge: '3', label: '경사로 도시', z: -132.5 },
  { index: 4, badge: '4', label: '로봇팔 다리', z: -203.5 },
  { index: 5, badge: '5', label: '하늘 계단', z: -225.5 },
  { index: 6, badge: '★', label: '결승 · 우승', z: -282.5 },
];

export const Minimap: React.FC<MinimapProps> = ({ hud }) => {
  const [collapsed, setCollapsed] = useState(false);

  // Progress from start (z = 4.0) to finish line (z = -277.2)
  const rawProgress = (4.0 - hud.playerZ) / (4.0 - -277.2);
  const progressPct = hud.isVictory
    ? 100
    : Math.max(0, Math.min(99, Math.round(rawProgress * 100)));

  const px = Math.max(12, Math.min(96, mapX(hud.playerX)));
  const py = Math.max(12, Math.min(258, mapY(hud.playerZ)));
  const arrowDeg = ((Math.PI - hud.playerYaw) * 180) / Math.PI;

  const currentStageIdx = hud.isVictory ? 6 : hud.checkpointIndex;

  return (
    <aside
      aria-label="전체 코스 미니맵"
      className="pointer-events-auto fixed right-3 top-28 z-15 sm:right-5 sm:top-20"
    >
      <div className="w-44 overflow-hidden rounded-2xl border-2 border-white/25 bg-slate-900/90 text-white shadow-xl sm:w-48">
        {/* Minimap Header & Collapse Toggle */}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 bg-slate-800/95 px-3 py-2 text-left transition-colors hover:bg-slate-700"
          title={collapsed ? '미니맵 펼치기' : '미니맵 접기'}
        >
          <div className="flex items-center gap-1.5">
            <MapIcon className="h-3.5 w-3.5 shrink-0 text-yellow-400" />
            <span className="text-xs font-extrabold text-yellow-300">미니맵</span>
            <span className="rounded bg-blue-600/80 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
              {progressPct}%
            </span>
          </div>
          {collapsed ? (
            <ChevronDown className="h-4 w-4 text-slate-300" />
          ) : (
            <ChevronUp className="h-4 w-4 text-slate-300" />
          )}
        </button>

        {!collapsed && (
          <div className="px-2 pb-2 pt-1.5">
            <svg
              viewBox="0 0 182 268"
              className="block h-auto w-full select-none"
              role="img"
              aria-label="시작 섬부터 1~5 스테이지, 결승선까지 현재 위치를 보여주는 지도"
            >
              {/* Subtle vertical guide spine */}
              <line
                x1={mapX(0)}
                y1={mapY(-282.5)}
                x2={mapX(0)}
                y2={mapY(0)}
                stroke="#1e293b"
                strokeWidth="3"
                strokeDasharray="3 3"
              />

              {/* Start Island */}
              <rect
                {...mapRect(0, 0, 18, 18)}
                rx="3"
                fill="#1d4ed8"
                stroke="#60a5fa"
                strokeWidth="1"
              />

              {/* Stage 1: 안개 숲 */}
              <rect {...mapRect(0, -24, 10, 10)} rx="2" fill="#0f766e" stroke="#2dd4bf" strokeWidth="1" />
              <rect {...mapRect(0, -48, 3.8, 38)} rx="1" fill="#115e59" />

              {/* Stage 2: 조용한 공장 */}
              <rect {...mapRect(0, -72, 10, 10)} rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
              <rect {...mapRect(0, -88.5, 5.2, 21)} rx="1" fill="#475569" />
              <rect {...mapRect(0, -102.2, 3.6, 3.6)} rx="1" fill="#38bdf8" opacity="0.8" />
              <rect {...mapRect(-1.8, -107.2, 3.6, 3.6)} rx="1" fill="#38bdf8" opacity="0.8" />
              <rect {...mapRect(1.8, -112.2, 3.6, 3.6)} rx="1" fill="#38bdf8" opacity="0.8" />
              <rect {...mapRect(0, -117.2, 3.6, 3.6)} rx="1" fill="#38bdf8" opacity="0.8" />
              <rect {...mapRect(0, -123.5, 5.2, 6.5)} rx="1" fill="#475569" />

              {/* Stage 3: 경사로 도시 (Right Ramp, Left Elevator, Hidden Ramp) */}
              <rect {...mapRect(0, -132.5, 10, 10)} rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
              {/* Blocked stairs */}
              <rect {...mapRect(0, -146.5, 4.2, 13)} rx="1" fill="#7f1d1d" opacity="0.65" />
              {/* Right accessible ramp */}
              <rect {...mapRect(5.9, -135, 4.4, 5)} rx="1" fill="#0284c7" />
              <rect {...mapRect(6.8, -146.5, 3.8, 18)} rx="1" fill="#0ea5e9" />
              {/* Mid Plaza */}
              <rect {...mapRect(0, -159.5, 19, 8)} rx="2" fill="#1d4ed8" />
              {/* Blocked upper stairs */}
              <rect {...mapRect(0, -172, 4.4, 11)} rx="1" fill="#7f1d1d" opacity="0.65" />
              {/* Left Elevator */}
              <rect {...mapRect(-5.5, -170.6, 4.6, 15)} rx="1" fill="#38bdf8" />
              {/* Hidden Right Ramp */}
              <rect {...mapRect(7.6, -171.1, 3.4, 15.2)} rx="1" fill="#eab308" opacity="0.85" />
              {/* Upper Plaza & Exit Bridge */}
              <rect {...mapRect(0, -183.5, 19, 9.6)} rx="2" fill="#1d4ed8" />
              <rect {...mapRect(0, -193.5, 4.8, 10.4)} rx="1" fill="#0ea5e9" />

              {/* Stage 4: 로봇팔 다리 놓기 */}
              <rect {...mapRect(0, -203.5, 14, 12)} rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
              <rect {...mapRect(-5.5, -212.8, 4.6, 6.8)} rx="1" fill="#475569" />
              {[0, 1, 2].map((slotIdx) => {
                const slotZ = -211.3 - slotIdx * 3.6;
                const filled = slotIdx < hud.craneBlocksPlaced;
                return (
                  <rect
                    key={slotIdx}
                    {...mapRect(0, slotZ, 4.2, 3.2)}
                    rx="0.8"
                    fill={filled ? '#eab308' : '#0f172a'}
                    stroke="#22d3ee"
                    strokeWidth="0.9"
                    strokeDasharray={filled ? undefined : '1.5 1.5'}
                  />
                );
              })}

              {/* Stage 5: 하늘 계단 */}
              <rect {...mapRect(0, -225.5, 10, 10)} rx="2" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
              <rect {...mapRect(0, -234.2, 4.2, 3.8)} rx="1" fill="#eab308" />
              <rect {...mapRect(0, -240, 3.4, 3.4)} rx="1" fill="#facc15" />
              <rect {...mapRect(0, -247.5, 7.5, 7)} rx="2" fill="#0284c7" />
              <rect {...mapRect(0, -256.5, 7.4, 9)} rx="1" fill="#2563eb" />
              <rect {...mapRect(0, -268.3, 4.2, 12)} rx="1" fill="#38bdf8" />

              {/* Victory Island & Finish Line */}
              <rect
                {...mapRect(0, -282.5, 14, 14)}
                rx="3"
                fill="#d97706"
                stroke="#fde047"
                strokeWidth="1.2"
              />
              <line
                x1={mapX(-6.5)}
                y1={mapY(-277.2)}
                x2={mapX(6.5)}
                y2={mapY(-277.2)}
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeDasharray="2 2"
              />

              {/* Stage Milestones & Korean Labels */}
              {STAGE_MARKERS.map((st) => {
                const sy = mapY(st.z);
                const isDone = currentStageIdx > st.index;
                const isCurrent = currentStageIdx === st.index;

                const dotColor = isDone
                  ? '#10b981'
                  : isCurrent
                    ? '#facc15'
                    : '#475569';
                const textColor = isDone
                  ? '#6ee7b7'
                  : isCurrent
                    ? '#fde047'
                    : '#94a3b8';

                return (
                  <g key={st.index}>
                    {/* Connector line from island edge to label */}
                    <line
                      x1={mapX(st.index === 3 ? 9.5 : 6.2)}
                      y1={sy}
                      x2={96}
                      y2={sy}
                      stroke={isCurrent ? '#facc15' : '#334155'}
                      strokeWidth={isCurrent ? '1.2' : '0.8'}
                      strokeDasharray={isCurrent ? undefined : '2 2'}
                    />
                    {/* Stage badge pill on right */}
                    <rect
                      x="97"
                      y={sy - 8}
                      width="81"
                      height="16"
                      rx="4"
                      fill={isCurrent ? 'rgba(250, 204, 21, 0.16)' : 'rgba(15, 23, 42, 0.72)'}
                      stroke={isCurrent ? '#facc15' : isDone ? '#10b981' : '#334155'}
                      strokeWidth="0.9"
                    />
                    <circle cx="106" cy={sy} r="5.2" fill={dotColor} />
                    <text
                      x="106"
                      y={sy + 2.8}
                      textAnchor="middle"
                      fontSize={st.badge.length > 1 ? '4.8' : '6.8'}
                      fontWeight="800"
                      fill={isCurrent ? '#0f172a' : '#ffffff'}
                    >
                      {isDone ? '✓' : st.badge}
                    </text>
                    <text
                      x="114.5"
                      y={sy + 3}
                      fontSize="8.2"
                      fontWeight={isCurrent ? '800' : '700'}
                      fill={textColor}
                    >
                      {st.label}
                    </text>
                  </g>
                );
              })}

              {/* Real-time Player Marker ("나") */}
              <g
                transform={`translate(${px.toFixed(1)}, ${py.toFixed(1)})`}
                style={{ transition: 'transform 90ms linear' }}
              >
                <circle r="7.5" fill="rgba(34, 211, 238, 0.28)" stroke="#22d3ee" strokeWidth="1.2" />
                <g transform={`rotate(${arrowDeg.toFixed(1)})`}>
                  <polygon
                    points="0,-6 4.6,4.5 0,2.2 -4.6,4.5"
                    fill="#facc15"
                    stroke="#0f172a"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            </svg>

            {/* Footer Progress Bar & Legend */}
            <div className="mt-1 border-t border-white/10 pt-1.5 px-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-yellow-400 to-emerald-400 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
                  <span>내 위치</span>
                </span>
                <span className="flex items-center gap-1 text-emerald-300">
                  <span>완료 ✓</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
