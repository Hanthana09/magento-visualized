import { AnimatePresence, motion, useReducedMotion, type Transition } from 'framer-motion';

/**
 * With prefers-reduced-motion, every scene change is instant: the scene jumps
 * straight to the step's end state (framer's reducedMotion="user" alone still fades).
 */
function useMotion(t: Transition): Transition {
  return useReducedMotion() ? { duration: 0 } : t;
}

export type NodeDef = {
  id: string;
  label: string;
  sub?: string;
  x: number; // centre x
  y: number; // centre y
  w?: number;
  h?: number;
};

const DEFAULT_W = 156;
const DEFAULT_H = 58;

export const size = (n: NodeDef) => ({ w: n.w ?? DEFAULT_W, h: n.h ?? DEFAULT_H });

export type NodeStatus = 'idle' | 'active' | 'match' | 'miss';

export function SceneNode({ node, status }: { node: NodeDef; status: NodeStatus }) {
  const { w, h } = size(node);
  const transition = useMotion({ duration: 0.35 });
  return (
    <motion.g
      className={`node ${status}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: status === 'miss' ? 0.45 : 1, y: 0 }}
      transition={transition}
    >
      <rect x={node.x - w / 2} y={node.y - h / 2} width={w} height={h} rx={10} />
      <text x={node.x} y={node.y - (node.sub ? 4 : -4)} className="node-label" textAnchor="middle">
        {node.label}
      </text>
      {node.sub && (
        <text x={node.x} y={node.y + 14} className="node-sub" textAnchor="middle">
          {node.sub}
        </text>
      )}
    </motion.g>
  );
}

/** Straight arrow between two nodes, clipped to the node borders. */
export function Edge({ from, to, active }: { from: NodeDef; to: NodeDef; active: boolean }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const clip = (n: NodeDef, sx: number, sy: number) => {
    const { w, h } = size(n);
    const tx = sx === 0 ? Infinity : w / 2 / Math.abs(sx);
    const ty = sy === 0 ? Infinity : h / 2 / Math.abs(sy);
    return Math.min(tx, ty) + 4 / Math.hypot(sx, sy); // small gap
  };
  const t1 = clip(from, dx, dy);
  const t2 = clip(to, dx, dy);
  const x1 = from.x + dx * t1;
  const y1 = from.y + dy * t1;
  const x2 = to.x - dx * t2;
  const y2 = to.y - dy * t2;
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      className={`edge ${active ? 'active' : ''}`}
      markerEnd={active ? 'url(#arrow-active)' : 'url(#arrow)'}
    />
  );
}

/** The "request" token that travels between nodes. */
export function Packet({ at, label }: { at: NodeDef; label?: string }) {
  const transition = useMotion({ type: 'spring', stiffness: 90, damping: 16 });
  return (
    <motion.g
      initial={false}
      animate={{ x: at.x, y: at.y - size(at).h / 2 - 2 }}
      transition={transition}
    >
      <circle r={9} className="packet-glow" />
      <circle r={5} className="packet" />
      {label && (
        <text y={-16} textAnchor="middle" className="packet-label">
          {label}
        </text>
      )}
    </motion.g>
  );
}

export function ArrowDefs() {
  return (
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--line)" />
      </marker>
      <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
      </marker>
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* Group: a labelled box around related nodes (a module or a layer).   */
/* ------------------------------------------------------------------ */

export function Group({
  x,
  y,
  w,
  h,
  label,
  active = false,
}: {
  /** Top-left corner. */
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  active?: boolean;
}) {
  return (
    <g className={`group ${active ? 'active' : ''}`}>
      <rect x={x} y={y} width={w} height={h} rx={14} />
      <text x={x + 12} y={y + 18} className="group-label">
        {label}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Callout: a short note, optionally pointing at a spot in the scene.  */
/* ------------------------------------------------------------------ */

export function Callout({
  x,
  y,
  w = 200,
  text,
  to,
}: {
  /** Top-left corner of the note. */
  x: number;
  y: number;
  w?: number;
  /** Lines of text; keep each short, SVG text does not wrap. */
  text: string[];
  /** Optional point the note points at. */
  to?: { x: number; y: number };
}) {
  const lineH = 15;
  const h = text.length * lineH + 14;
  // Leader line starts at the nearest point on the note's border.
  const from = to && {
    x: Math.min(Math.max(to.x, x), x + w),
    y: Math.min(Math.max(to.y, y), y + h),
  };
  const transition = useMotion({ duration: 0.3 });
  return (
    <motion.g
      className="callout"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={transition}
      style={{ transformOrigin: `${x + w / 2}px ${y + h / 2}px` }}
    >
      {to && from && (
        <>
          <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="callout-line" />
          <circle cx={to.x} cy={to.y} r={3.5} className="callout-dot" />
        </>
      )}
      <rect x={x} y={y} width={w} height={h} rx={8} />
      {text.map((t, i) => (
        <text key={i} x={x + 10} y={y + 19 + i * lineH} className="callout-text">
          {t}
        </text>
      ))}
    </motion.g>
  );
}

/* ------------------------------------------------------------------ */
/* Stack: frames pushed and popped (plugin chain, call stack).         */
/* ------------------------------------------------------------------ */

export type StackFrame = {
  id: string;
  label: string;
  sub?: string;
  status?: NodeStatus;
};

/**
 * Frames are listed bottom first (index 0 is the bottom of the stack).
 * Frames animate in and out as the list changes, so a step only declares
 * which frames are on the stack.
 */
export function Stack({
  x,
  y,
  w = 220,
  frameH = 40,
  gap = 6,
  title,
  frames,
}: {
  /** Bottom-left corner of the stack base. */
  x: number;
  y: number;
  w?: number;
  frameH?: number;
  gap?: number;
  title?: string;
  frames: StackFrame[];
}) {
  const transition = useMotion({ duration: 0.3 });
  return (
    <g className="stack">
      <line x1={x - 6} y1={y + 4} x2={x + w + 6} y2={y + 4} className="stack-base" />
      {title && (
        <text x={x + w / 2} y={y + 22} textAnchor="middle" className="stack-title">
          {title}
        </text>
      )}
      <AnimatePresence initial={false}>
        {frames.map((f, i) => {
          const fy = y - (i + 1) * (frameH + gap) + gap;
          return (
            <motion.g
              key={f.id}
              className={`node ${f.status ?? 'idle'}`}
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: f.status === 'miss' ? 0.45 : 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={transition}
            >
              <rect x={x} y={fy} width={w} height={frameH} rx={8} />
              <text x={x + 12} y={fy + (f.sub ? frameH / 2 - 3 : frameH / 2 + 5)} className="node-label">
                {f.label}
              </text>
              {f.sub && (
                <text x={x + 12} y={fy + frameH / 2 + 12} className="node-sub">
                  {f.sub}
                </text>
              )}
            </motion.g>
          );
        })}
      </AnimatePresence>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Table: database rows (EAV value tables, entity tables).             */
/* ------------------------------------------------------------------ */

export type TableRow = {
  id: string;
  cells: string[];
  status?: NodeStatus;
};

export function Table({
  x,
  y,
  title,
  columns,
  widths,
  rows,
  rowH = 26,
}: {
  /** Top-left corner. */
  x: number;
  y: number;
  /** Table name, shown above the header. */
  title?: string;
  columns: string[];
  /** Column widths in scene units, one per column. */
  widths: number[];
  rows: TableRow[];
  rowH?: number;
}) {
  const transition = useMotion({ duration: 0.3 });
  const w = widths.reduce((a, b) => a + b, 0);
  const colX = widths.map((_, i) => x + widths.slice(0, i).reduce((a, b) => a + b, 0));
  const top = title ? y + 20 : y;
  return (
    <g className="table">
      {title && (
        <text x={x} y={y + 13} className="table-title">
          {title}
        </text>
      )}
      <rect x={x} y={top} width={w} height={rowH * (rows.length + 1)} rx={8} className="table-frame" />
      {columns.map((c, i) => (
        <text key={c} x={colX[i] + 8} y={top + rowH / 2 + 4} className="table-head">
          {c}
        </text>
      ))}
      <AnimatePresence initial={false}>
        {rows.map((r, ri) => {
          const ry = top + rowH * (ri + 1);
          return (
            <motion.g
              key={r.id}
              className={`table-row ${r.status ?? 'idle'}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: r.status === 'miss' ? 0.45 : 1 }}
              exit={{ opacity: 0 }}
              transition={transition}
            >
              <rect x={x + 1} y={ry} width={w - 2} height={rowH} />
              {r.cells.map((c, ci) => (
                <text key={ci} x={colX[ci] + 8} y={ry + rowH / 2 + 4} className="table-cell">
                  {c}
                </text>
              ))}
            </motion.g>
          );
        })}
      </AnimatePresence>
    </g>
  );
}
