import { useState } from 'react';
import {
  ArrowDefs,
  Callout,
  Edge,
  Group,
  Packet,
  SceneNode,
  Stack,
  Table,
  type NodeDef,
  type StackFrame,
} from '../scene/primitives';

/**
 * Dev-only page (#/dev/primitives): renders every scene primitive so the smoke
 * test exercises them before a lesson does. Not linked from the sidebar.
 * The sample labels are placeholders, not course content.
 */
const a: NodeDef = { id: 'a', label: 'SceneNode', sub: 'active', x: 110, y: 80 };
const b: NodeDef = { id: 'b', label: 'SceneNode', sub: 'match', x: 330, y: 80 };

const allFrames: StackFrame[] = [
  { id: 'f1', label: 'Frame 1', sub: 'bottom' },
  { id: 'f2', label: 'Frame 2', status: 'active' },
  { id: 'f3', label: 'Frame 3', sub: 'top', status: 'match' },
];

export function PrimitivesGallery() {
  const [depth, setDepth] = useState(3);
  return (
    <div className="lesson-main gallery">
      <header className="lesson-head">
        <h1>Scene primitives</h1>
        <p>Developer reference for the SVG building blocks in src/scene/primitives.tsx.</p>
      </header>
      <svg viewBox="0 0 1000 420" className="scene" role="img" aria-label="Scene primitives gallery">
        <ArrowDefs />
        <Group x={20} y={20} w={420} h={130} label="Group" active />
        <Edge from={a} to={b} active />
        <SceneNode node={a} status="active" />
        <SceneNode node={b} status="match" />
        <Packet at={b} label="Packet" />
        <Callout x={40} y={200} w={220} text={['Callout with a leader line', 'pointing at a node.']} to={{ x: 110, y: 109 }} />
        <Stack x={500} y={380} title="Stack" frames={allFrames.slice(0, depth)} />
        <Table
          x={760}
          y={40}
          title="Table"
          columns={['id', 'col', 'value']}
          widths={[40, 80, 100]}
          rows={[
            { id: 'r1', cells: ['1', 'a', 'idle'] },
            { id: 'r2', cells: ['2', 'b', 'active'], status: 'active' },
            { id: 'r3', cells: ['3', 'c', 'match'], status: 'match' },
            { id: 'r4', cells: ['4', 'd', 'miss'], status: 'miss' },
          ]}
        />
      </svg>
      <div className="gallery-controls">
        <button className="btn" onClick={() => setDepth((d) => Math.max(d - 1, 0))}>Pop frame</button>
        <button className="btn" onClick={() => setDepth((d) => Math.min(d + 1, allFrames.length))}>Push frame</button>
      </div>
    </div>
  );
}
