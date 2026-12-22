import { describe, expect, it } from 'vitest';
import {
  frameSize, getPixelFormat, packPfncLsb, unpackPfncLsb, packMipiRaw10, unpackMipiRaw10,
  packMipiRaw12, unpackMipiRaw12, packGigEMono12Packed, unpackGigEMono12Packed, encodeSamples, decodeSamples, PIXEL_FORMATS,
} from './pixelFormats';

describe('frameSize (1000×1000 worked example, no padding/metadata)', () => {
  const cases: [string, number][] = [
    ['Mono8', 1e6], ['BayerRG8', 1e6], ['BayerRG10p', 1.25e6], ['BayerRG12p', 1.5e6],
    ['BayerRG12', 2e6], ['RGB8', 3e6], ['RGB16', 6e6],
  ];
  it.each(cases)('%s → %d bytes', (id, bytes) => {
    expect(frameSize(1000, 1000, getPixelFormat(id).bitsPerPixel).totalBytes).toBe(bytes);
  });
  it('1600×720 Mono8 and RGB24', () => {
    expect(frameSize(1600, 720, 8).totalBytes).toBe(1_152_000);
    expect(frameSize(1600, 720, 24).totalBytes).toBe(3_456_000);
  });
  it('row alignment adds padding', () => {
    const f = frameSize(10, 2, 24, { rowAlignment: 4 });
    expect(f.rowBytes).toBe(30);
    expect(f.stride).toBe(32);
    expect(f.paddingPerRow).toBe(2);
    expect(f.totalBytes).toBe(64);
  });
  it('rejects invalid sizes', () => {
    expect(() => frameSize(0, 10, 8)).toThrow();
    expect(() => frameSize(-1, 10, 8)).toThrow();
  });
});

describe('packing codecs', () => {
  const s10 = [0, 1023, 512, 0x2a5, 7, 1000, 3, 256];
  const s12 = [0, 4095, 0xabc, 0x123, 2048, 1];
  it('PFNC 10p round trip and size', () => {
    const b = packPfncLsb(s10, 10);
    expect(b.length).toBe(10);
    expect(unpackPfncLsb(b, s10.length, 10)).toEqual(s10);
  });
  it('PFNC 12p known layout: byte0=p0[7:0], byte1=p1[3:0]<<4|p0[11:8], byte2=p1[11:4]', () => {
    expect(Array.from(packPfncLsb([0xabc, 0x123], 12))).toEqual([0xbc, 0x3a, 0x12]);
  });
  it('MIPI RAW10 known layout', () => {
    expect(Array.from(packMipiRaw10([0x3ff, 0x000, 0x201, 0x002]))).toEqual([0xff, 0x00, 0x80, 0x00, 0b10_01_00_11]);
    expect(unpackMipiRaw10(packMipiRaw10(s10), s10.length)).toEqual(s10);
  });
  it('MIPI RAW12 known layout', () => {
    expect(Array.from(packMipiRaw12([0xabc, 0x123]))).toEqual([0xab, 0x12, 0x3c]);
    expect(unpackMipiRaw12(packMipiRaw12(s12), s12.length)).toEqual(s12);
  });
  it('GigE legacy Mono12Packed known layout', () => {
    expect(Array.from(packGigEMono12Packed([0xabc, 0x123]))).toEqual([0xab, 0x3c, 0x12]);
    expect(unpackGigEMono12Packed(packGigEMono12Packed(s12), s12.length)).toEqual(s12);
  });
  it('rejects out-of-range samples', () => {
    expect(() => packPfncLsb([1024], 10)).toThrow();
    expect(() => packMipiRaw10([1, 2, 3])).toThrow();
  });
  it('encode/decode round-trips every single-sample format', () => {
    for (const f of PIXEL_FORMATS.filter((p) => p.channels === 1)) {
      const max = 2 ** f.validBits - 1;
      const vals = [0, max, Math.floor(max / 3), 1];
      expect(decodeSamples(f.id, encodeSamples(f.id, vals), vals.length)).toEqual(vals);
    }
  });
});
