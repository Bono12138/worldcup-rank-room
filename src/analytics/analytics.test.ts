import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_EVENT_NAMES,
  createAnalytics,
  sanitizeAnalyticsProps,
} from './analytics';

describe('privacy-safe analytics', () => {
  it('only allows product events we explicitly support', () => {
    expect(ANALYTICS_EVENT_NAMES).toEqual([
      'page_view',
      'nav_click',
      'tab_change',
      'metric_switch',
      'department_select',
      'table_interaction',
      'data_snapshot_seen',
      'share_card_open',
      'share_card_download',
      'share_card_native',
      'share_card_copy_link',
      'wechat_qr_open',
    ]);
  });

  it('strips identity-like, nested, and unapproved properties before tracking', () => {
    const props = sanitizeAnalyticsProps({
      page: 'darkHorses',
      from: 'overview',
      to: 'darkHorses',
      tab: 'rank',
      metric: 'participantCount',
      action: 'sort',
      component: 'nav',
      channel: 'github',
      cardKind: 'participant',
      shareMethod: 'download',
      snapshotId: '20260701T145519+0800',
      participantBucket: 'small',
      rosterBucket: 'large',
      employeeId: 'Alice',
      displayName: '花名A',
      departmentLabel: '部门A',
      Nickname: 'Alice',
      Employee_Code: 'E001',
      Department_Path: '总部/增长部',
      prediction: 'win',
      rawApiResponse: { secret: true },
      nested: { value: 1 },
      unknown: 'value',
    });

    expect(props).toEqual({
      page: 'darkHorses',
      from: 'overview',
      to: 'darkHorses',
      tab: 'rank',
      metric: 'participantCount',
      action: 'sort',
      component: 'nav',
      channel: 'github',
      cardKind: 'participant',
      shareMethod: 'download',
      snapshotId: '20260701T145519+0800',
      participantBucket: 'small',
    });
  });

  it('does not emit anything unless analytics is enabled and the event is allowed', () => {
    const captured: Array<{ event: string; props: Record<string, string | number | boolean> }> = [];
    const disabled = createAnalytics({
      enabled: false,
      sink: (event, props) => captured.push({ event, props }),
    });

    disabled.track('nav_click', { page: 'overview' });
    expect(captured).toEqual([]);

    const enabled = createAnalytics({
      enabled: true,
      sink: (event, props) => captured.push({ event, props }),
    });

    enabled.track('unknown_event', { page: 'overview' });
    enabled.track('nav_click', { page: 'darkHorses', employeeId: 'Alice' });

    expect(captured).toEqual([
      {
        event: 'nav_click',
        props: { page: 'darkHorses' },
      },
    ]);
  });
});
