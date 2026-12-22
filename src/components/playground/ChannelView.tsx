import { useMemo, useState } from 'react';
import { Segmented } from '@/components/ui';
import { extractChannel, fromRGBA, tintChannel, toGray, toRGBA, type Luma } from '@/lib/image/color';
import InspectableCanvas from './InspectableCanvas';
import type { RGBAImage } from './canvasUtils';

/** R, G, B planes (as gray or tinted) plus the luma image. */
export default function ChannelView({ image, luma }: { image: RGBAImage; luma: Luma }) {
  const [mode, setMode] = useState<'gray' | 'tinted'>('gray');
  const views = useMemo(() => {
    const img = fromRGBA(image.data, image.width, image.height);
    const mk = (i: ReturnType<typeof toGray>) => ({ width: image.width, height: image.height, data: toRGBA(i) });
    return [
      { label: 'R channel', img: mk(mode === 'gray' ? extractChannel(img, 0) : tintChannel(img, 0)) },
      { label: 'G channel', img: mk(mode === 'gray' ? extractChannel(img, 1) : tintChannel(img, 1)) },
      { label: 'B channel', img: mk(mode === 'gray' ? extractChannel(img, 2) : tintChannel(img, 2)) },
      { label: `Gray (${luma === 'bt601' ? 'BT.601' : 'BT.709'})`, img: mk(toGray(img, luma)) },
    ];
  }, [image, mode, luma]);
  return (
    <div className="space-y-3">
      <Segmented
        label="Channel display"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'gray', label: 'Channels as gray' },
          { value: 'tinted', label: 'Channels tinted' },
        ]}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {views.map((v) => (
          <InspectableCanvas key={v.label} image={v.img} luma={luma} label={v.label} />
        ))}
      </div>
      <p className="text-xs text-muted">
        A bright area in the R plane means a high red sample there. In gray mode each plane is shown as intensity; in tinted mode the
        other two channels are zero. Hover a plane to read its sample values.
      </p>
    </div>
  );
}
