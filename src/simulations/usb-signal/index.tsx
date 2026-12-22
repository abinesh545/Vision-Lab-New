import { useState } from 'react';
import { Tabs } from '@/components/ui';
import type { SimulationProps } from '../types';
import UsbNrzi from './UsbNrzi';
import Enc8b10bView from './Enc8b10bView';
import Block132View from './Block132View';

type Mode = 'nrzi' | '8b10b' | '128b132b';

export default function UsbSignal({ embedded }: SimulationProps) {
  const [mode, setMode] = useState<Mode>('nrzi');
  return (
    <div className="flex flex-col gap-4">
      <Tabs<Mode>
        value={mode}
        onChange={setMode}
        tabs={[
          { id: 'nrzi', label: 'USB 2.0: NRZI + bit stuffing' },
          { id: '8b10b', label: 'USB 3.x Gen 1: 8b/10b' },
          { id: '128b132b', label: '128b/132b (simplified)' },
        ]}
      />
      {mode === 'nrzi' && <UsbNrzi embedded={embedded} />}
      {mode === '8b10b' && <Enc8b10bView embedded={embedded} />}
      {mode === '128b132b' && <Block132View />}
    </div>
  );
}
