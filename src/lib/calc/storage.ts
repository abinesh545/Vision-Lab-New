import { assertNonNegative, assertPositive, assertPositiveInt, assertRange } from './validate';

export const SECONDS_PER_DAY = 86_400;
/** Month = 30 days for planning (documented assumption). */
export const DAYS_PER_MONTH = 30;

export interface StorageInput {
  /** Stored bytes per image (after compression, excluding metadata). */
  imageBytes: number;
  /** Extra metadata / sidecar bytes per image. */
  metadataBytes?: number;
  fps: number;
  cameras: number;
  hoursPerDay: number;
  /** Percentage of recording hours in which images are actually saved (0–100]. */
  dutyCyclePct?: number;
  /** Shift length for the per-shift figure, h. */
  shiftHours?: number;
  retentionDays: number;
  /** Capacity margin (filesystem overhead, growth), percent ≥ 0. */
  marginPct?: number;
}

export interface StorageResult {
  bytesPerImage: number;
  /** Average stored bytes per second while recording (incl. duty cycle). */
  bytesPerSecond: number;
  bytesPerMinute: number;
  bytesPerHour: number;
  bytesPerShift: number;
  bytesPerDay: number;
  bytesPerMonth: number;
  imagesPerDay: number;
  imagesRetained: number;
  /** Data for the full retention period without margin. */
  retainedBytes: number;
  /** Retained × (1 + margin). */
  requiredBytes: number;
}

export function storageCapacity(i: StorageInput): StorageResult {
  assertPositive('image size', i.imageBytes);
  const meta = i.metadataBytes ?? 0;
  assertNonNegative('metadata', meta);
  assertPositive('fps', i.fps);
  assertPositiveInt('cameras', i.cameras);
  assertRange('hours per day', i.hoursPerDay, 0, 24);
  assertPositive('hours per day', i.hoursPerDay);
  const duty = (i.dutyCyclePct ?? 100) / 100;
  assertRange('duty cycle', duty, 1e-12, 1);
  const shift = i.shiftHours ?? 8;
  assertPositive('shift length', shift);
  assertPositive('retention days', i.retentionDays);
  const margin = (i.marginPct ?? 0) / 100;
  assertNonNegative('margin', margin);

  const bytesPerImage = i.imageBytes + meta;
  const bytesPerSecond = bytesPerImage * i.fps * i.cameras * duty;
  const bytesPerHour = bytesPerSecond * 3600;
  const bytesPerDay = bytesPerHour * i.hoursPerDay;
  const imagesPerDay = i.fps * i.cameras * duty * 3600 * i.hoursPerDay;
  const retainedBytes = bytesPerDay * i.retentionDays;
  return {
    bytesPerImage,
    bytesPerSecond,
    bytesPerMinute: bytesPerSecond * 60,
    bytesPerHour,
    bytesPerShift: bytesPerSecond * 3600 * Math.min(shift, i.hoursPerDay),
    bytesPerDay,
    bytesPerMonth: bytesPerDay * DAYS_PER_MONTH,
    imagesPerDay,
    imagesRetained: imagesPerDay * i.retentionDays,
    retainedBytes,
    requiredBytes: retainedBytes * (1 + margin),
  };
}

/** Recording duration (s) that fits in `capacityBytes` at `bytesPerSecond`. */
export function recordingTime(capacityBytes: number, bytesPerSecond: number): number {
  assertPositive('capacity', capacityBytes);
  assertPositive('data rate', bytesPerSecond);
  return capacityBytes / bytesPerSecond;
}

/** Space (bytes) needed for `durationS` seconds at `bytesPerSecond`. */
export function requiredSpace(durationS: number, bytesPerSecond: number): number {
  assertPositive('duration', durationS);
  assertPositive('data rate', bytesPerSecond);
  return durationS * bytesPerSecond;
}

export type DiskType = 'hdd' | 'sata-ssd' | 'nvme' | 'raid' | 'nas';

/** Typical small-random-write IOPS — ESTIMATES for warnings only, not specifications. */
export const TYPICAL_WRITE_IOPS: Record<DiskType, number> = {
  hdd: 150,
  'sata-ssd': 30_000,
  nvme: 150_000,
  raid: 600,
  nas: 2_000,
};

export interface DiskWriteInput {
  /** Bytes per file written. */
  fileBytes: number;
  /** Files written per second (all cameras). */
  filesPerS: number;
  /** Rated sequential write, bytes/s. */
  diskBytesPerS: number;
  /** Derating for sustained / filled / concurrent use, percent [0, 100). */
  deratingPct?: number;
  diskType?: DiskType;
  /** I/O block size used to estimate operations per file, bytes. */
  ioBytes?: number;
}

export interface DiskWriteResult {
  requiredBytesPerS: number;
  effectiveDiskBytesPerS: number;
  utilisation: number;
  headroomBytesPerS: number;
  /** Rough write ops/s: data blocks + ~2 metadata ops (create/close) per file. */
  estimatedIops: number;
  typicalIops: number;
  iopsUtilisation: number;
}

export function diskWriteThroughput(i: DiskWriteInput): DiskWriteResult {
  assertPositive('file size', i.fileBytes);
  assertPositive('files per second', i.filesPerS);
  assertPositive('disk write speed', i.diskBytesPerS);
  const derating = (i.deratingPct ?? 0) / 100;
  assertRange('derating', derating, 0, 0.999999);
  const io = i.ioBytes ?? 1024 * 1024;
  assertPositive('I/O size', io);
  const requiredBytesPerS = i.fileBytes * i.filesPerS;
  const effectiveDiskBytesPerS = i.diskBytesPerS * (1 - derating);
  const estimatedIops = i.filesPerS * (Math.ceil(i.fileBytes / io) + 2);
  const typicalIops = TYPICAL_WRITE_IOPS[i.diskType ?? 'nvme'];
  return {
    requiredBytesPerS,
    effectiveDiskBytesPerS,
    utilisation: requiredBytesPerS / effectiveDiskBytesPerS,
    headroomBytesPerS: effectiveDiskBytesPerS - requiredBytesPerS,
    estimatedIops,
    typicalIops,
    iopsUtilisation: estimatedIops / typicalIops,
  };
}
