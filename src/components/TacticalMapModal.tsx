import { X, Compass, Plane } from 'lucide-react';
import { BUILDINGS, LANDMARKS, ROAD_SEGMENTS } from '../game/worldData';
import type { HudSnapshot } from '../game/types';

interface TacticalMapModalProps {
  snap: HudSnapshot;
  onClose: () => void;
}

const SIZE = 420;
const SCALE = 1.92; // maps world radius ~104 -> ~200px inside 420px canvas
const CX = SIZE / 2;
const CY = SIZE / 2;

const wx = (x: number) => CX + x * SCALE;
const wz = (z: number) => CY + z * SCALE;

export function TacticalMapModal({ snap, onClose }: TacticalMapModalProps) {
  const playerDeg = (-snap.playerYaw * 180) / Math.PI;

  return (
    <div
      data-testid="tactical-map-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 select-none"
      style={{ backgroundColor: 'rgba(4, 10, 16, 0.88)' }}
      onClick={onClose}
    >
      <div
        className="relative flex h-[min(94vh,430px)] w-[min(96vw,680px)] flex-col sm:flex-row gap-2.5 rounded-xl border border-[#f5c451]/65 p-2.5 sm:p-3 shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'rgba(9, 17, 26, 0.98)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full Island SVG Map */}
        <div
          className="relative flex-1 min-h-0 overflow-hidden rounded-lg border border-sky-300/30 flex items-center justify-center"
          style={{ backgroundColor: '#0c3b52' }}
        >
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full max-h-full max-w-full">
            {/* Subtle ocean grid */}
            <defs>
              <pattern id="mapGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(186,230,253,0.1)" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width={SIZE} height={SIZE} fill="#0b3a50" />
            <rect width={SIZE} height={SIZE} fill="url(#mapGrid)" />

            {/* Island beach & main lush landmass */}
            <circle cx={CX} cy={CY} r={100 * SCALE} fill="#e1cfa1" />
            <circle cx={CX} cy={CY} r={92 * SCALE} fill="#5c8e45" />
            <circle cx={CX} cy={CY} r={70 * SCALE} fill="#52823c" opacity={0.55} />

            {/* Roads */}
            {ROAD_SEGMENTS.map((r, i) => (
              <line
                key={i}
                x1={wx(r.x1)}
                y1={wz(r.z1)}
                x2={wx(r.x2)}
                y2={wz(r.z2)}
                stroke="#cbb286"
                strokeWidth={Math.max(2.5, r.width * SCALE * 0.72)}
                strokeLinecap="round"
              />
            ))}

            {/* Buildings (2-story villas in amber, enterables highlighted) */}
            {BUILDINGS.map((b) => {
              const isTall = b.kind === 'tower' || b.kind === 'lighthouse' || b.kind === 'villa2';
              const fill =
                b.kind === 'villa2'
                  ? '#f59e0b'
                  : b.kind === 'tower' || b.kind === 'lighthouse'
                    ? '#fbbf24'
                    : b.enterable
                      ? '#475569'
                      : '#263241';
              return (
                <rect
                  key={b.id}
                  x={wx(b.x - b.w / 2)}
                  y={wz(b.z - b.d / 2)}
                  width={Math.max(5, b.w * SCALE)}
                  height={Math.max(5, b.d * SCALE)}
                  fill={fill}
                  stroke={isTall ? '#fef08a' : '#e2e8f0'}
                  strokeWidth={isTall ? 1.2 : 0.7}
                  rx={1}
                />
              );
            })}

            {/* Vietnamese POI Landmark Labels */}
            {LANDMARKS.map((lm) => (
              <g key={lm.id} transform={`translate(${wx(lm.x)}, ${wz(lm.z)})`}>
                <text
                  textAnchor="middle"
                  y={-6}
                  fontSize="11.5"
                  fontWeight="800"
                  fill="#0b1219"
                  stroke="#0b1219"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                >
                  {lm.name}
                </text>
                <text
                  textAnchor="middle"
                  y={-6}
                  fontSize="11.5"
                  fontWeight="800"
                  fill="#fef9c3"
                >
                  {lm.name}
                </text>
              </g>
            ))}

            {/* Gloo walls */}
            {snap.glooWalls.map((gw, i) => (
              <rect
                key={`gw_${i}`}
                x={wx(gw.x) - 4}
                y={wz(gw.z) - 2}
                width={8}
                height={4}
                fill="#38bdf8"
              />
            ))}

            {/* Next white safe zone */}
            <circle
              cx={wx(snap.zoneTarget.x)}
              cy={wz(snap.zoneTarget.z)}
              r={Math.max(3, snap.zoneTarget.r * SCALE)}
              fill="none"
              stroke="#ffffff"
              strokeWidth={2}
              strokeDasharray="6 4"
              opacity={0.95}
            />

            {/* Current blue safe zone */}
            <circle
              cx={wx(snap.zoneCurrent.x)}
              cy={wz(snap.zoneCurrent.z)}
              r={Math.max(3, snap.zoneCurrent.r * SCALE)}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={3}
            />

            {/* Airdrop crate */}
            {snap.airdropPos && (
              <g transform={`translate(${wx(snap.airdropPos.x)}, ${wz(snap.airdropPos.z)})`}>
                <rect x={-6} y={-6} width={12} height={12} fill="#f59e0b" stroke="#0b1219" strokeWidth={1.6} rx={1.5} />
                <text y={3.5} textAnchor="middle" fontSize="9" fontWeight="900" fill="#0b1219">A</text>
              </g>
            )}

            {/* Allies & Enemies */}
            {snap.minimapEnemies.map((e, i) => {
              if (e.isKnocked) {
                return (
                  <g key={`en_${i}`} transform={`translate(${wx(e.x)}, ${wz(e.z)})`}>
                    <circle r={6.5} fill="#f97316" stroke="#fef08a" strokeWidth={1.6} />
                    <text y={3.5} textAnchor="middle" fontSize="10" fontWeight="900" fill="#0b1219">!</text>
                  </g>
                );
              }
              return (
                <circle
                  key={`en_${i}`}
                  cx={wx(e.x)}
                  cy={wz(e.z)}
                  r={e.isAlly ? 5 : e.isDropping ? 5.2 : e.firing ? 5.8 : 4.2}
                  fill={e.isAlly ? '#38bdf8' : e.isDropping ? '#fde047' : e.firing ? '#ef4444' : '#f97316'}
                  stroke="#0f172a"
                  strokeWidth={1.4}
                />
              );
            })}

            {/* Airplane path & icon */}
            {snap.plane && (
              <g>
                <line
                  x1={wx(snap.plane.startX)}
                  y1={wz(snap.plane.startZ)}
                  x2={wx(snap.plane.endX)}
                  y2={wz(snap.plane.endZ)}
                  stroke="#fde047"
                  strokeWidth={2.6}
                  strokeDasharray="7 5"
                  opacity={0.95}
                />
                <g transform={`translate(${wx(snap.plane.x)}, ${wz(snap.plane.z)}) rotate(${(-snap.plane.heading * 180) / Math.PI})`}>
                  <polygon
                    points="0,-10 3.6,-2.5 11,2 11,4.2 3,2 2,7.5 5,9.5 5,10.8 0,9 -5,10.8 -5,9.5 -2,7.5 -3,2 -11,4.2 -11,2 -3.6,-2.5"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth={1.2}
                  />
                </g>
              </g>
            )}

            {/* Player marker */}
            {snap.phase !== 'plane' && (
              <g transform={`translate(${wx(snap.playerX)}, ${wz(snap.playerZ)}) rotate(${playerDeg})`}>
                <circle r={8} fill="rgba(253,224,71,0.22)" />
                <polygon points="0,-9 6.5,7.5 0,3.2 -6.5,7.5" fill="#fde047" stroke="#0f172a" strokeWidth={1.6} />
              </g>
            )}
          </svg>

          <span className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded bg-black/60 px-2 py-0.5 text-[10px] font-bold tracking-widest text-white">
            BẮC
          </span>
        </div>

        {/* Right Info / Legend Column */}
        <div className="flex sm:w-[190px] shrink-0 flex-col justify-between gap-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-[#fde047]" />
                <h2 className="font-display text-base font-bold tracking-wide text-white">
                  Bản Đồ Đảo
                </h2>
              </div>
              <button
                type="button"
                data-testid="close-map-btn"
                aria-label="Đóng bản đồ"
                onClick={onClose}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg border border-white/15 bg-white/5 p-2 text-[11px]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                Vị trí hiện tại
              </div>
              <div className="mt-0.5 font-display text-sm font-bold text-[#fde047]">
                {snap.activeLandmark}
              </div>
              <div className={`mt-1 text-[11px] font-semibold ${snap.inStorm ? 'text-sky-300' : 'text-white/85'}`}>
                {snap.zoneStatus === 'shrinking'
                  ? `Vòng bo ${snap.zonePhase} đang thu hẹp`
                  : snap.zoneStatus === 'final'
                    ? 'Vòng bo cuối!'
                    : `Bo ${snap.zonePhase} thu sau ${snap.zoneTimer}s`}
              </div>
              {snap.plane && (
                <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-amber-200">
                  <Plane className="h-3 w-3" />
                  <span>Máy bay còn {snap.plane.timeLeft}s</span>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-white/15 bg-white/5 p-2">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white/60">
                Chú thích
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-1 gap-1.5 text-[10px] font-semibold text-white/85">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#fde047] border border-black" />
                  <span>Bạn</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
                  <span>Đồng đội</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f97316] ring-1 ring-[#fde047]" />
                  <span>Đồng đội bị gục</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
                  <span>Địch nổ súng</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#f59e0b]" />
                  <span>Nhà 2 tầng / Tháp</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border border-white border-dashed" />
                  <span>Bo tiếp theo</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full cursor-pointer rounded-lg border border-[#fde047]/70 bg-[#f59e0b] py-1.5 font-display text-xs font-bold tracking-wider text-[#0b1219] hover:bg-[#fbbf24]"
          >
            ĐÓNG [TAB / ESC]
          </button>
        </div>
      </div>
    </div>
  );
}
