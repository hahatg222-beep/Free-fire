import { BUILDINGS, ROAD_SEGMENTS } from '../game/worldData';
import type { HudSnapshot } from '../game/types';

interface MinimapProps {
  snap: HudSnapshot;
  onOpenMap?: () => void;
}

const SIZE = 132;
const SCALE = 0.54; // world radius ~112 -> ~60.5px inside 132px box
const CX = SIZE / 2;
const CY = SIZE / 2;

const wx = (x: number) => CX + x * SCALE;
const wz = (z: number) => CY + z * SCALE;

export function Minimap({ snap, onOpenMap }: MinimapProps) {
  const playerDeg = (-snap.playerYaw * 180) / Math.PI;

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        tabIndex={-1}
        data-testid="minimap-btn"
        aria-label="Mở bản đồ đảo"
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          onOpenMap?.();
        }}
        className="pointer-events-auto relative h-[88px] w-[88px] sm:h-[132px] sm:w-[132px] cursor-pointer overflow-hidden rounded-full border-2 border-[#f5c451]/75 shadow-lg transition-transform active:scale-95 hover:border-[#fde047]"
        style={{
          backgroundColor: 'rgba(13, 62, 82, 0.92)',
        }}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full h-full">
          {/* Island coastline silhouette */}
          <circle cx={CX} cy={CY} r={100 * SCALE} fill="#e1cfa1" />
          <circle cx={CX} cy={CY} r={92 * SCALE} fill="#5c8e45" />

          {/* Roads */}
          {ROAD_SEGMENTS.map((r, i) => (
            <line
              key={i}
              x1={wx(r.x1)}
              y1={wz(r.z1)}
              x2={wx(r.x2)}
              y2={wz(r.z2)}
              stroke="#c4aa7e"
              strokeWidth={r.width * SCALE * 0.72}
              strokeLinecap="round"
            />
          ))}

          {/* Real buildings */}
          {BUILDINGS.map((b) => (
            <rect
              key={b.id}
              x={wx(b.x - b.w / 2)}
              y={wz(b.z - b.d / 2)}
              width={Math.max(3, b.w * SCALE)}
              height={Math.max(3, b.d * SCALE)}
              fill={b.kind === 'tower' || b.kind === 'lighthouse' ? '#f59e0b' : '#2d3748'}
              stroke="#f8fafc"
              strokeWidth={b.kind === 'tower' ? 0.9 : 0.4}
              rx={0.5}
            />
          ))}

          {/* Gloo Walls */}
          {snap.glooWalls.map((gw, i) => (
            <rect
              key={`gw_${i}`}
              x={wx(gw.x) - 2.5}
              y={wz(gw.z) - 1}
              width={5}
              height={2}
              fill="#38bdf8"
            />
          ))}

          {/* Next white safe zone */}
          <circle
            cx={wx(snap.zoneTarget.x)}
            cy={wz(snap.zoneTarget.z)}
            r={Math.max(2, snap.zoneTarget.r * SCALE)}
            fill="none"
            stroke="#ffffff"
            strokeWidth={1.3}
            strokeDasharray="3 2"
            opacity={0.92}
          />

          {/* Current blue safe zone */}
          <circle
            cx={wx(snap.zoneCurrent.x)}
            cy={wz(snap.zoneCurrent.z)}
            r={Math.max(2, snap.zoneCurrent.r * SCALE)}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.9}
          />

          {/* Airdrop marker */}
          {snap.airdropPos && (
            <g transform={`translate(${wx(snap.airdropPos.x)}, ${wz(snap.airdropPos.z)})`}>
              <rect x={-3.5} y={-3.5} width={7} height={7} fill="#f59e0b" stroke="#111827" strokeWidth={1} />
            </g>
          )}

          {/* Allies & enemies */}
          {snap.minimapEnemies.map((e, i) =>
            e.isKnocked ? (
              <g key={`en_${i}`} transform={`translate(${wx(e.x)}, ${wz(e.z)})`}>
                <circle r={4.2} fill="#f97316" stroke="#fef08a" strokeWidth={1.1} />
                <text y={2.4} textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#0b1219">!</text>
              </g>
            ) : (
              <circle
                key={`en_${i}`}
                cx={wx(e.x)}
                cy={wz(e.z)}
                r={e.isAlly ? 2.6 : e.isDropping ? 2.8 : e.firing ? 3.2 : 2.2}
                fill={e.isAlly ? '#38bdf8' : e.isDropping ? '#fde047' : e.firing ? '#ef4444' : '#f97316'}
                stroke={e.isAlly ? '#082f49' : e.isDropping ? '#b45309' : '#0f172a'}
                strokeWidth={e.isDropping ? 1.2 : 0.8}
              />
            )
          )}

          {/* Transport airplane flight path & icon */}
          {snap.plane && (
            <g>
              <line
                x1={wx(snap.plane.startX)}
                y1={wz(snap.plane.startZ)}
                x2={wx(snap.plane.endX)}
                y2={wz(snap.plane.endZ)}
                stroke="#fde047"
                strokeWidth={1.6}
                strokeDasharray="3 2.5"
                opacity={0.9}
              />
              <g
                transform={`translate(${wx(snap.plane.x)}, ${wz(snap.plane.z)}) rotate(${(-snap.plane.heading * 180) / Math.PI})`}
              >
                <polygon
                  points="0,-6 2.2,-1.5 6.8,1.2 6.8,2.6 1.8,1.2 1.2,4.6 3.1,5.8 3.1,6.6 0,5.5 -3.1,6.6 -3.1,5.8 -1.2,4.6 -1.8,1.2 -6.8,2.6 -6.8,1.2 -2.2,-1.5"
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth={0.7}
                />
              </g>
            </g>
          )}

          {/* Player arrow */}
          {snap.phase !== 'plane' && (
            <g transform={`translate(${wx(snap.playerX)}, ${wz(snap.playerZ)}) rotate(${playerDeg})`}>
              <polygon points="0,-5.5 4,4.5 0,2 -4,4.5" fill="#fde047" stroke="#0f172a" strokeWidth={1} />
            </g>
          )}
        </svg>

        {/* Compass north marker */}
        <span className="font-display pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-bold tracking-wider text-white/90 hud-shadow">
          B
        </span>
        {/* Expand map hint */}
        <span
          className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 rounded px-1.5 py-[1px] text-[7px] sm:text-[8px] font-bold tracking-wider text-[#fde047]"
          style={{ backgroundColor: 'rgba(10,17,26,0.8)' }}
        >
          Bản đồ
        </span>
      </button>

      {/* Location + Zone phase compact readout */}
      <div
        className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5 rounded px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold leading-tight tracking-wide text-white"
        style={{ backgroundColor: 'rgba(10, 17, 26, 0.78)', border: '1px solid rgba(255,255,255,0.14)' }}
      >
        <span className="text-[#fde047] whitespace-nowrap">{snap.activeLandmark}</span>
        <span aria-hidden="true" className="hidden sm:inline text-white/50">·</span>
        <span className={`whitespace-nowrap ${snap.inStorm ? 'text-sky-300' : 'text-white/90'}`}>
          {snap.zoneStatus === 'shrinking'
            ? `Bo ${snap.zonePhase} đang thu`
            : snap.zoneStatus === 'final'
              ? 'Bo cuối'
              : `Bo ${snap.zonePhase}: ${snap.zoneTimer}s`}
        </span>
      </div>
    </div>
  );
}
