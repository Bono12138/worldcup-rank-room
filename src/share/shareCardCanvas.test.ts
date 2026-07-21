import { describe, expect, it } from 'vitest';
import {
  EVENT_SHARE_CARD_TITLE,
  EVENT_SHARE_DEPARTMENT_LIMIT,
  EVENT_SHARE_LEADER_LIMIT,
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  shareDeliveryFor,
} from './shareCardCanvas';

describe('share-card delivery policy', () => {
  it('uses a 4:5 high-definition canvas', () => {
    expect(SHARE_CARD_WIDTH).toBe(1080);
    expect(SHARE_CARD_HEIGHT).toBe(1350);
  });

  it('uses native sharing only when the browser can share a file', () => {
    expect(shareDeliveryFor({ hasShare: true, canShareFile: true })).toBe('native');
    expect(shareDeliveryFor({ hasShare: true, canShareFile: false })).toBe('download');
    expect(shareDeliveryFor({ hasShare: false, canShareFile: false })).toBe('download');
  });

  it('keeps the event share-card title generic enough for demo data', () => {
    expect(EVENT_SHARE_CARD_TITLE).toBe('2026 国际足球赛事（演示）');
  });

  it('reserves three rows for each event-specific TOP3 panel', () => {
    expect(EVENT_SHARE_LEADER_LIMIT).toBe(3);
    expect(EVENT_SHARE_DEPARTMENT_LIMIT).toBe(3);
    expect(EVENT_SHARE_CARD_TITLE).toContain('演示');
  });
});
