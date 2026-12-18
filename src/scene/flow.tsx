import type { ReactNode } from 'react';
import type { SceneProps } from '../types';
import { ArrowDefs, Callout, Edge, Group, Packet, SceneNode, type NodeDef, type NodeStatus } from './primitives';

/**
 * A generic "boxes and arrows" scene: nodes, edges between them, optional
 * groups and callouts, and a packet. Most lessons only need this; each one
 * declares node text, edges and a wide plus a compact layout.
 */
export type FlowState = {
  /** Nodes highlighted at this step. Edges light up when both ends are active. */
  active: string[];
  /** Node the packet sits on (no packet if omitted). */
  packet?: string;
  packetLabel?: string;
  /** Optional nodes (see `optional`) that are visible at this step. */
  show?: string[];
  /** Node drawn as the chosen one. */
  match?: string;
  /** Nodes drawn faded (tried and skipped). */
  miss?: string[];
  /** Groups drawn highlighted. */
  groups?: string[];
  /** Callout to show, by id. */
  callout?: string;
};

type Box = { x: number; y: number; w?: number; h?: number };

type FlowLayout = {
  viewBox: string;
  nodes: Record<string, Box>;
  /** Labelled boxes; `when` = only drawn while that optional node is visible. */
  groups?: Record<string, { x: number; y: number; w: number; h: number; label: string; when?: string }>;
  callouts?: Record<string, { x: number; y: number; w: number; to?: { x: number; y: number } }>;
  /** Edges ("from>to") this layout leaves out, where they would cross nodes. */
  hideEdges?: string[];
};

type FlowSpec<S extends FlowState> = {
  ariaLabel: string;
  text: Record<string, { label: string; sub?: string }>;
  edges: [string, string][];
  /** Nodes only drawn when listed in `state.show`. */
  optional?: string[];
  calloutText?: Record<string, string[]>;
  wide: FlowLayout;
  narrow: FlowLayout;
  /** Extra SVG drawn above the nodes and below the packet (tables, notes). */
  extras?: (state: S, compact: boolean) => ReactNode;
};

export function makeFlowScene<S extends FlowState>(spec: FlowSpec<S>) {
  const ids = Object.keys(spec.text);
  const optional = new Set(spec.optional ?? []);

  // Fail at module load (so validate and the smoke test catch it) if a layout
  // misses a node or an edge names an unknown node.
  for (const [name, l] of [['wide', spec.wide], ['narrow', spec.narrow]] as const) {
    for (const id of ids) if (!l.nodes[id]) throw new Error(`${spec.ariaLabel}: ${name} layout has no "${id}"`);
  }
  for (const [a, b] of spec.edges) {
    if (!spec.text[a] || !spec.text[b]) throw new Error(`${spec.ariaLabel}: edge ${a}>${b} names an unknown node`);
  }

  function FlowScene({ state, compact }: SceneProps<S>) {
    const layout = compact ? spec.narrow : spec.wide;
    const node = (id: string): NodeDef => ({ id, ...spec.text[id], ...layout.nodes[id] });
    const visible = (id: string) => !optional.has(id) || Boolean(state.show?.includes(id));
    const status = (id: string): NodeStatus => {
      if (state.match === id) return 'match';
      if (state.miss?.includes(id)) return 'miss';
      return state.active.includes(id) ? 'active' : 'idle';
    };
    const hidden = new Set(layout.hideEdges ?? []);
    const callout = state.callout && layout.callouts?.[state.callout];

    return (
      <svg viewBox={layout.viewBox} className="scene" role="img" aria-label={spec.ariaLabel}>
        <ArrowDefs />
        {Object.entries(layout.groups ?? {}).map(([id, g]) =>
          g.when && !visible(g.when) ? null : (
            <Group key={id} {...g} active={Boolean(state.groups?.includes(id))} />
          ),
        )}
        {spec.edges.map(([a, b]) =>
          hidden.has(`${a}>${b}`) || !visible(a) || !visible(b) ? null : (
            <Edge
              key={`${a}>${b}`}
              from={node(a)}
              to={node(b)}
              active={state.active.includes(a) && state.active.includes(b)}
            />
          ),
        )}
        {ids.filter(visible).map((id) => (
          <SceneNode key={id} node={node(id)} status={status(id)} />
        ))}
        {spec.extras?.(state, compact)}
        {callout && state.callout && (
          <Callout key={state.callout} {...callout} text={spec.calloutText?.[state.callout] ?? []} />
        )}
        {state.packet && <Packet at={node(state.packet)} label={state.packetLabel} />}
      </svg>
    );
  }

  const refs = (s: S) => [
    ...s.active,
    ...(s.packet ? [s.packet] : []),
    ...(s.show ?? []),
    ...(s.match ? [s.match] : []),
    ...(s.miss ?? []),
  ];

  return { Scene: FlowScene, nodeIds: ids, refs };
}
