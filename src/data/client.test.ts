import { describe, expect, it, vi } from 'vitest';
import { loadDashboardData } from './client';

function jsonResponse(value: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => value,
  };
}

describe('public dashboard data client', () => {
  it('loads manifest first, then composes modular public datasets into the dashboard view model', async () => {
    const responses: Record<string, unknown> = {
      '/data/manifest.json': {
        schemaVersion: 1,
        generatedAt: '2026-07-01T14:55:19+08:00',
        updatedAtLabel: '2026-07-01 14:55 CST',
        snapshotId: '20260701T145519+0800',
        baselineSnapshotId: '20260630T185748+0800',
        baselineMode: 'previousCalendarDay',
        datasets: {
          overview: 'overview.json',
          leaderboard: 'leaderboard.json',
          darkHorses: 'dark-horses.json',
          departments: 'departments.json',
          matches: 'matches.json',
          awards: 'awards.json',
          methodology: 'methodology.json',
        },
        visibility: 'public',
        privacy: {
          participantNameMode: 'pseudonymized',
          departmentNameMode: 'pseudonymized',
          ambiguousNicknameCount: 1,
          minimumDepartmentParticipants: 1,
        },
      },
      '/data/overview.json': {
        copy: {
          title: '榜单情报室',
          subtitle: '只读数据站',
          updateWindow: '通常每日 14:30-15:00 后刷新',
        },
        hero: {
          focusRank: 4,
          focusRankDelta: 8,
          focusTotalScore: 120,
          biggestRankDelta: 12,
          openMatchCount: 3,
          leaderboardCount: 68,
          departmentCount: 6,
        },
        topThree: [{ displayName: '参赛者 A', rank: 1 }],
      },
      '/data/leaderboard.json': {
        rows: [{ displayName: '参赛者 B', rank: 2 }],
        winRateLeaders: [{ displayName: '参赛者 C', rank: 3 }],
      },
      '/data/dark-horses.json': {
        byRank: [{ displayName: '参赛者 D', rank: 4 }],
        byScore: [{ displayName: '参赛者 E', rank: 5 }],
      },
      '/data/departments.json': {
        rows: [
          {
            departmentLabel: '部门 A',
            participantCount: 2,
            totalScoreSum: 100,
            avgScorePerParticipant: 50,
            submissionCountSum: 20,
            avgSubmissionPerParticipant: 10,
            correctCountSum: 12,
            avgCorrectPerParticipant: 6,
            aiQuestionBonusSum: 5,
            aiBonusParticipantCount: 1,
          },
        ],
      },
      '/data/matches.json': {
        openMatches: [{ matchLabel: 'Team A vs Team B', submissionCount: 22 }],
      },
      '/data/awards.json': {
        aiQuestionBonusLeaders: [{ displayName: '参赛者 A', aiQuestionBonus: 10 }],
      },
      '/data/methodology.json': {
        updateWindow: '通常每日 14:30-15:00 后刷新',
        notes: ['公开数据已脱敏'],
      },
    };
    const fetcher = vi.fn(async (input: string) => {
      const value = responses[input];
      if (!value) {
        throw new Error(`Unexpected fetch: ${input}`);
      }
      return jsonResponse(value);
    });

    const data = await loadDashboardData({ baseUrl: '/data', fetcher });

    expect(fetcher.mock.calls[0][0]).toBe('/data/manifest.json');
    expect(fetcher).toHaveBeenCalledTimes(8);
    expect(data.snapshotId).toBe('20260701T145519+0800');
    expect(data.baselineMode).toBe('previousCalendarDay');
    expect(data.hero.focusRankDelta).toBe(8);
    expect(data.leaderboard[0].displayName).toBe('参赛者 B');
    expect(data.winRateLeaders[0].displayName).toBe('参赛者 C');
    expect(data.darkHorsesByRank[0].displayName).toBe('参赛者 D');
    expect(data.departmentMetrics[0].departmentLabel).toBe('部门 A');
    expect(data.openMatches[0].matchLabel).toBe('Team A vs Team B');
    expect(data.awards.aiQuestionBonusLeaders[0].displayName).toBe('参赛者 A');
    expect(data.methodology.notes[0]).toBe('公开数据已脱敏');
  });

  it('ignores legacy roster-denominator privacy fields when building department levels', async () => {
    const responses: Record<string, unknown> = {
      '/data/manifest.json': {
        schemaVersion: 1,
        generatedAt: '2026-07-01T14:55:19+08:00',
        updatedAtLabel: '2026-07-01 14:55 CST',
        snapshotId: '20260701T145519+0800',
        baselineSnapshotId: '20260630T185748+0800',
        datasets: {
          overview: 'overview.json',
          leaderboard: 'leaderboard.json',
          darkHorses: 'dark-horses.json',
          departments: 'departments.json',
          matches: 'matches.json',
          awards: 'awards.json',
          methodology: 'methodology.json',
        },
        privacy: {
          participantNameMode: 'nickname',
          departmentNameMode: 'departmentDisplay',
          ambiguousNicknameCount: 0,
          minimumDepartmentRoster: 99,
        },
      },
      '/data/overview.json': {
        copy: {
          title: '榜单情报室',
          subtitle: '只读数据站',
          updateWindow: '通常每日 14:30-15:00 后刷新',
        },
        hero: {
          focusRank: 1,
          focusRankDelta: 0,
          focusTotalScore: 120,
          biggestRankDelta: 0,
          openMatchCount: 0,
          leaderboardCount: 1,
          departmentCount: 1,
        },
        topThree: [],
      },
      '/data/leaderboard.json': {
        rows: [],
        winRateLeaders: [],
      },
      '/data/dark-horses.json': {
        byRank: [],
        byScore: [],
      },
      '/data/departments.json': {
        rows: [
          {
            departmentLabel: '风险管理部',
            participantCount: 1,
            totalScoreSum: 120,
            avgScorePerParticipant: 120,
            submissionCountSum: 24,
            avgSubmissionPerParticipant: 24,
            correctCountSum: 21,
            avgCorrectPerParticipant: 21,
            aiQuestionBonusSum: 20,
            aiBonusParticipantCount: 1,
          },
        ],
      },
      '/data/matches.json': {
        openMatches: [],
      },
      '/data/awards.json': {
        aiQuestionBonusLeaders: [],
      },
      '/data/methodology.json': {
        updateWindow: '通常每日 14:30-15:00 后刷新',
        notes: [],
      },
    };
    const fetcher = vi.fn(async (input: string) => jsonResponse(responses[input]));

    const data = await loadDashboardData({ baseUrl: '/data', fetcher });

    expect(data.departmentLevels[0].minParticipantCount).toBe(1);
    expect(JSON.stringify(data.privacy)).not.toContain('minimumDepartmentRoster');
  });

  it('preserves internal visibility, nicknames, and department labels when the manifest is internal', async () => {
    const responses: Record<string, unknown> = {
      '/data/manifest.json': {
        schemaVersion: 1,
        generatedAt: '2026-07-01T14:55:19+08:00',
        updatedAtLabel: '2026-07-01 14:55 CST',
        snapshotId: '20260701T145519+0800',
        baselineSnapshotId: '20260630T185748+0800',
        baselineMode: 'previousCalendarDay',
        visibility: 'internal',
        datasets: {
          overview: 'overview.json',
          leaderboard: 'leaderboard.json',
          darkHorses: 'dark-horses.json',
          departments: 'departments.json',
          matches: 'matches.json',
          awards: 'awards.json',
          methodology: 'methodology.json',
        },
        privacy: {
          participantNameMode: 'nickname',
          departmentNameMode: 'departmentDisplay',
          ambiguousNicknameCount: 0,
          minimumDepartmentParticipants: 1,
        },
      },
      '/data/overview.json': {
        copy: {
          title: '榜单情报室',
          subtitle: '受限网络内只读数据站',
          updateWindow: '通常每日 14:30-15:00 后刷新',
        },
        hero: {
          focusRank: 2,
          focusRankDelta: 3,
          focusTotalScore: 95,
          biggestRankDelta: 12,
          openMatchCount: 0,
          leaderboardCount: 2,
          departmentCount: 2,
        },
        topThree: [{ displayName: 'Alice', departmentLabel: '总部 / 增长部', rank: 2 }],
      },
      '/data/leaderboard.json': {
        rows: [{ displayName: 'Alice', departmentLabel: '总部 / 增长部', rank: 2 }],
        winRateLeaders: [{ displayName: 'Bob', departmentLabel: '总部 / 研究部', rank: 8 }],
      },
      '/data/dark-horses.json': {
        byRank: [{ displayName: 'Alice', departmentLabel: '总部 / 增长部', rank: 2 }],
        byScore: [{ displayName: 'Bob', departmentLabel: '总部 / 研究部', rank: 8 }],
      },
      '/data/departments.json': {
        rows: [
          {
            departmentLabel: '总部 / 增长部',
            participantCount: 1,
            totalScoreSum: 95,
            avgScorePerParticipant: 95,
            submissionCountSum: 21,
            avgSubmissionPerParticipant: 21,
            correctCountSum: 16,
            avgCorrectPerParticipant: 16,
            aiQuestionBonusSum: 15,
            aiBonusParticipantCount: 1,
          },
        ],
      },
      '/data/matches.json': {
        openMatches: [],
      },
      '/data/awards.json': {
        aiQuestionBonusLeaders: [
          { displayName: 'Alice', departmentLabel: '总部 / 增长部', aiQuestionBonus: 15 },
        ],
      },
      '/data/methodology.json': {
        updateWindow: '通常每日 14:30-15:00 后刷新',
        notes: ['受限版本仅在授权网络内可见'],
        participantNameMode: 'nickname',
        departmentNameMode: 'departmentDisplay',
      },
    };
    const fetcher = vi.fn(async (input: string) => jsonResponse(responses[input]));

    const data = await loadDashboardData({ baseUrl: '/data', fetcher });

    expect(data.visibility).toBe('internal');
    expect(data.privacy.participantNameMode).toBe('nickname');
    expect(data.leaderboard[0].displayName).toBe('Alice');
    expect(data.leaderboard[0].departmentLabel).toBe('总部 / 增长部');
    expect(data.departmentMetrics[0].departmentLabel).toBe('总部 / 增长部');
    expect(JSON.stringify(data)).not.toContain('employeeId');
    expect(JSON.stringify(data)).not.toContain('Employee_Code');
  });

  it('raises a useful error when a public data file cannot be loaded', async () => {
    const fetcher = vi.fn(async () => ({
      ok: false,
      status: 404,
      json: async () => ({}),
    }));

    await expect(loadDashboardData({ baseUrl: '/data', fetcher })).rejects.toThrow(
      'Unable to load /data/manifest.json: HTTP 404',
    );
  });
});
