import React, { useMemo } from 'react';
import { applyAlgorithmString, COLOR_HEX, createSolvedCube, indexByPosition, MASKED_HEX } from '../cube/cubeEngine';
import { CFOPCase, ColorKey, CubieState, FaceKey } from '../cube/types';

interface CaseDiagramSVGProps {
  cfopCase: CFOPCase;
  size?: number;
}

const DARK_FILL = '#252b37';
const BORDER_STROKE = '#0d1017';

function renderTopDownSVG(cubies: CubieState[], isOLL: boolean, size: number) {
  const byPos = indexByPosition(cubies);

  const cellColor = (x: number, z: number, face: FaceKey): string => {
    const c = byPos.get(`${x},1,${z}`);
    const col = c?.stickers[face];
    if (!col) return DARK_FILL;
    if (isOLL) {
      return col === 'Y' ? COLOR_HEX.Y : DARK_FILL;
    }
    return COLOR_HEX[col];
  };

  // Layout inside 100x100 viewBox:
  // Top side bar: y=6..15, Bottom side bar: y=85..94
  // Left side bar: x=6..15, Right side bar: x=85..94
  // 3x3 U grid: x=18..82, y=18..82 (each tile 20x20, gap 2)
  const xs = [-1, 0, 1];
  const zs = [-1, 0, 1];

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="case-svg">
      <rect x="16" y="16" width="68" height="68" rx="6" fill={BORDER_STROKE} />

      {/* 3x3 U face */}
      {zs.map((z, row) =>
        xs.map((x, col) => (
          <rect
            key={`u-${x}-${z}`}
            x={19 + col * 21}
            y={19 + row * 21}
            width="19"
            height="19"
            rx="2.5"
            fill={cellColor(x, z, 'U')}
          />
        ))
      )}

      {/* Back side stickers (z = -1, face B) */}
      {xs.map((x, col) => (
        <rect
          key={`b-${x}`}
          x={19 + col * 21}
          y={7}
          width="19"
          height="7"
          rx="2"
          fill={cellColor(x, -1, 'B')}
          stroke={BORDER_STROKE}
          strokeWidth="1.2"
        />
      ))}

      {/* Front side stickers (z = 1, face F) */}
      {xs.map((x, col) => (
        <rect
          key={`f-${x}`}
          x={19 + col * 21}
          y={86}
          width="19"
          height="7"
          rx="2"
          fill={cellColor(x, 1, 'F')}
          stroke={BORDER_STROKE}
          strokeWidth="1.2"
        />
      ))}

      {/* Left side stickers (x = -1, face L) */}
      {zs.map((z, row) => (
        <rect
          key={`l-${z}`}
          x={7}
          y={19 + row * 21}
          width="7"
          height="19"
          rx="2"
          fill={cellColor(-1, z, 'L')}
          stroke={BORDER_STROKE}
          strokeWidth="1.2"
        />
      ))}

      {/* Right side stickers (x = 1, face R) */}
      {zs.map((z, row) => (
        <rect
          key={`r-${z}`}
          x={86}
          y={19 + row * 21}
          width="7"
          height="19"
          rx="2"
          fill={cellColor(1, z, 'R')}
          stroke={BORDER_STROKE}
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

function renderIsometricF2LSVG(cubies: CubieState[], size: number) {
  const byPos = indexByPosition(cubies);

  // Isometric projection of 3x3 cube showing U (top), F (front-left), R (front-right)
  // Using clean 2D isometric basis vectors:
  // Center of cube top-front-right vertex = (50, 50)
  // Step along +x (right-back): (+12.5, -7.2)
  // Step along +z (front-left): (-12.5, -7.2) -> Wait: let's define standard iso axes cleanly!
  // Let's map cube coordinates (u, v, w) in [0..3]^3:
  // x in [-1.5 .. +1.5] (L -> R), y in [-1.5 .. +1.5] (D -> U), z in [-1.5 .. +1.5] (B -> F)
  // Project (x, y, z):
  // screenX = 50 + (x - z) * 12.6? Wait:
  // Looking at F (+Z) on front-left and R (+X) on front-right and U (+Y) on top:
  // - Increasing X (L -> R) goes right-down: (+dx, +dy)? No, front-center edge is (x=+1.5, z=+1.5) -> middle bottom!
  // Let's verify:
  // Front-right-top corner (x=+1.5, y=+1.5, z=+1.5) is the CENTER vertex of the isometric hexagon!
  // Wait:
  // - From center (+1.5, +1.5, +1.5) moving along -X (toward L, across F face) goes UP-LEFT: (-cos30, -sin30)
  // - From center (+1.5, +1.5, +1.5) moving along -Z (toward B, across R face) goes UP-RIGHT: (+cos30, -sin30)
  // - From center (+1.5, +1.5, +1.5) moving along -Y (toward D) goes STRAIGHT DOWN: (0, +1)
  const scale = 14.2;
  const cx = 50;
  const cy = 50;
  const cos30 = 0.866;
  const sin30 = 0.5;

  const project = (x: number, y: number, z: number): [number, number] => {
    // Shift so (1.5, 1.5, 1.5) is (0, 0)
    const dx = 1.5 - x; // 0..3 going toward -X (left-up)
    const dz = 1.5 - z; // 0..3 going toward -Z (right-up)
    const dy = 1.5 - y; // 0..3 going toward -Y (down)
    const sx = cx + (dz - dx) * cos30 * scale;
    const sy = cy + dy * scale - (dz + dx) * sin30 * scale;
    return [sx, sy];
  };

  const f2lColor = (cubie: CubieState | undefined, face: FaceKey): string => {
    if (!cubie) return DARK_FILL;
    const col: ColorKey | undefined = cubie.stickers[face];
    if (!col) return DARK_FILL;
    return cubie.homePos[1] <= 0 ? COLOR_HEX[col] : MASKED_HEX;
  };

  const polyPoints = (pts: [number, number][]) =>
    pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');

  const quads: { key: string; points: string; fill: string }[] = [];
  const pad = 0.08;

  // U face (y = +1.5, cubie y = 1)
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      const c = byPos.get(`${x},1,${z}`);
      const pts = [
        project(x - 0.5 + pad, 1.5, z - 0.5 + pad),
        project(x + 0.5 - pad, 1.5, z - 0.5 + pad),
        project(x + 0.5 - pad, 1.5, z + 0.5 - pad),
        project(x - 0.5 + pad, 1.5, z + 0.5 - pad),
      ];
      quads.push({ key: `u-${x}-${z}`, points: polyPoints(pts), fill: f2lColor(c, 'U') });
    }
  }

  // F face (z = +1.5, cubie z = 1)
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      const c = byPos.get(`${x},${y},1`);
      const pts = [
        project(x - 0.5 + pad, y + 0.5 - pad, 1.5),
        project(x + 0.5 - pad, y + 0.5 - pad, 1.5),
        project(x + 0.5 - pad, y - 0.5 + pad, 1.5),
        project(x - 0.5 + pad, y - 0.5 + pad, 1.5),
      ];
      quads.push({ key: `f-${x}-${y}`, points: polyPoints(pts), fill: f2lColor(c, 'F') });
    }
  }

  // R face (x = +1.5, cubie x = 1)
  for (let z = -1; z <= 1; z++) {
    for (let y = -1; y <= 1; y++) {
      const c = byPos.get(`1,${y},${z}`);
      const pts = [
        project(1.5, y + 0.5 - pad, z + 0.5 - pad),
        project(1.5, y + 0.5 - pad, z - 0.5 + pad),
        project(1.5, y - 0.5 + pad, z - 0.5 + pad),
        project(1.5, y - 0.5 + pad, z + 0.5 - pad),
      ];
      quads.push({ key: `r-${z}-${y}`, points: polyPoints(pts), fill: f2lColor(c, 'R') });
    }
  }

  // Hexagon outline of the 3x3 cube
  const hex = polyPoints([
    project(-1.5, 1.5, -1.5),
    project(1.5, 1.5, -1.5),
    project(1.5, -1.5, -1.5),
    project(1.5, -1.5, 1.5),
    project(-1.5, -1.5, 1.5),
    project(-1.5, 1.5, 1.5),
  ]);

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="case-svg">
      <polygon points={hex} fill={BORDER_STROKE} stroke={BORDER_STROKE} strokeWidth="2.5" strokeLinejoin="round" />
      {quads.map((q) => (
        <polygon key={q.key} points={q.points} fill={q.fill} />
      ))}
    </svg>
  );
}

export const CaseDiagramSVG: React.FC<CaseDiagramSVGProps> = React.memo(({ cfopCase, size = 64 }) => {
  const state = useMemo(() => {
    try {
      return applyAlgorithmString(createSolvedCube(), cfopCase.setup);
    } catch {
      return createSolvedCube();
    }
  }, [cfopCase.setup]);

  if (cfopCase.stage === 'F2L') {
    return renderIsometricF2LSVG(state, size);
  }
  return renderTopDownSVG(state, cfopCase.stage === 'OLL', size);
});

CaseDiagramSVG.displayName = 'CaseDiagramSVG';

