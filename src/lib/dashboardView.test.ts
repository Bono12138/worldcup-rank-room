import { describe, expect, it } from 'vitest';
import type { DashboardPayload } from './dashboardView';
import {
  departmentAccentMap,
  departmentColorKey,
  departmentShortLabel,
  siteFeedbackCopy,
  siteFooterCopy,
  siteMastheadCopy,
} from './dashboardView';

describe('dashboard view helpers', () => {
  it('uses the smallest useful segment for a team label', () => {
    expect(departmentShortLabel('Demo League / Product Lab / Northstar Team')).toBe('Northstar Team');
    expect(departmentShortLabel('Demo League / Data Lab')).toBe('Data Lab');
  });

  it('assigns deterministic, varied accents to visible teams', () => {
    const labels = [
      'Demo League / Product Lab / Northstar Team',
      'Demo League / Data Lab / Telescope Team',
      'Demo League / Engineering Lab / Lighthouse Team',
      'Demo League / Operations Lab / Compass Team',
    ];
    const accents = departmentAccentMap(labels);

    expect(Object.keys(accents)).toHaveLength(labels.length);
    expect(new Set(labels.map((label) => accents[label].color)).size).toBe(labels.length);
    expect(departmentColorKey(labels[0])).toBe(departmentColorKey(labels[0]));
  });

  it('exposes public feedback and author routes', () => {
    expect(siteMastheadCopy({} as DashboardPayload).description).toContain('脱敏');
    expect(siteFooterCopy()).toEqual({
      text: 'Tournament Rank Room · Open-source reference implementation by Bono Ackerman',
      profileUrl: 'https://github.com/Bono12138',
      issueUrl: 'https://github.com/Bono12138/worldcup-rank-room/issues/new/choose',
    });
    expect(siteFeedbackCopy().quickActionLabel).toBe('复制模板并前往 GitHub Issues');
  });
});
