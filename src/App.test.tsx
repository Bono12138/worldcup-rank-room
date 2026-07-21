import { describe, expect, it } from 'vitest';
import { EVENT_SHARE_LABEL } from './App';

describe('event overview share entry', () => {
  it('uses a clear event-wide label without exposing contact information', () => {
    expect(EVENT_SHARE_LABEL).toBe('分享赛事全景');
    expect(EVENT_SHARE_LABEL).not.toContain('二维码');
  });
});
