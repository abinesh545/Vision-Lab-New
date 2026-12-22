import { beforeEach, describe, expect, it } from 'vitest';
import { createBackup, parseBackup, useUser, initialUserState } from './learning';

describe('user store', () => {
  beforeEach(() => useUser.getState().resetAll());

  it('tracks section completion', () => {
    useUser.getState().setSectionComplete('m01', 'photons', true);
    expect(useUser.getState().completed['m01/photons']).toBeTypeOf('number');
    useUser.getState().setSectionComplete('m01', 'photons', false);
    expect(useUser.getState().completed['m01/photons']).toBeUndefined();
  });

  it('toggles bookmarks', () => {
    const b = { id: 'calc:x', type: 'calculator' as const, path: '/calculators/x', title: 'X' };
    useUser.getState().toggleBookmark(b);
    expect(useUser.getState().isBookmarked('calc:x')).toBe(true);
    useUser.getState().toggleBookmark(b);
    expect(useUser.getState().isBookmarked('calc:x')).toBe(false);
  });

  it('flashcard Leitner promotion and reset', () => {
    useUser.getState().reviewFlashcard('c1', true);
    useUser.getState().reviewFlashcard('c1', true);
    expect(useUser.getState().flashcards.c1.box).toBe(2);
    useUser.getState().reviewFlashcard('c1', false);
    expect(useUser.getState().flashcards.c1.box).toBe(0);
    expect(useUser.getState().flashcards.c1.lapses).toBe(1);
  });

  it('backup round trip (replace)', () => {
    useUser.getState().setNote('m07', 'ADC notes');
    useUser.getState().setSectionComplete('m07', 'quantization', true);
    const backup = JSON.parse(JSON.stringify(createBackup(useUser.getState())));
    useUser.getState().resetAll();
    expect(useUser.getState().notes.m07).toBeUndefined();
    useUser.getState().importState(backup, 'replace');
    expect(useUser.getState().notes.m07.text).toBe('ADC notes');
    expect(useUser.getState().completed['m07/quantization']).toBeDefined();
  });

  it('merge keeps newer notes and unions progress', () => {
    useUser.getState().setNote('m01', 'local');
    const backup = createBackup({ ...initialUserState, notes: { m01: { text: 'old', updatedAt: 1 } }, completed: { 'm02/x': 5 } });
    useUser.getState().importState(backup, 'merge');
    expect(useUser.getState().notes.m01.text).toBe('local');
    expect(useUser.getState().completed['m02/x']).toBe(5);
  });

  it('rejects invalid backups', () => {
    expect(() => parseBackup(null)).toThrow();
    expect(() => parseBackup({ format: 'other' })).toThrow();
    expect(() => parseBackup({ format: 'visionlab-backup', version: 99, data: {} })).toThrow();
    const p = parseBackup({ format: 'visionlab-backup', version: 1, data: { notes: 'bad', bookmarks: [] } });
    expect(p.notes).toBeUndefined();
    expect(p.bookmarks).toEqual([]);
  });
});
