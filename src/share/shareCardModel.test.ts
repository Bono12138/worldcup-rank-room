import { describe, expect, it } from 'vitest';
import type {
  DashboardPayload,
  PublicDepartmentMetric,
  PublicRankingRow,
} from '../lib/dashboardView';
import {
  createDarkHorseShareRequest,
  createDepartmentShareRequest,
  createEventShareRequest,
  createParticipantShareRequest,
  createShareCardModel,
} from './shareCardModel';

const participant: PublicRankingRow = {
  displayName: '花名A',
  departmentLabel: '部门A',
  rank: 3,
  previousRank: 8,
  rankDelta: 5,
  totalScore: 130,
  scoreDelta: 15,
  correctCount: 18,
  correctDelta: 3,
  submissionCount: 22,
  submissionDelta: 2,
  winRate: 0.8182,
  predictionScore: 115,
  aiQuestionBonus: 15,
};

const department: PublicDepartmentMetric = {
  departmentLabel: '部门A',
  participantCount: 4,
  totalScoreSum: 520,
  avgScorePerParticipant: 130,
  submissionCountSum: 88,
  avgSubmissionPerParticipant: 22,
  correctCountSum: 72,
  avgCorrectPerParticipant: 18,
  aiQuestionBonusSum: 30,
  aiBonusParticipantCount: 2,
};

const eventLeaders: PublicRankingRow[] = [
  {
    ...participant,
    displayName: '花名A',
    departmentLabel: 'Demo League / Product Lab / 小团队A',
    rank: 1,
  },
  {
    ...participant,
    displayName: '花名B',
    departmentLabel: undefined,
    rank: 2,
  },
  {
    ...participant,
    displayName: '花名C',
    departmentLabel: 'Demo League / Data Lab / 小团队C',
    rank: 3,
  },
];

const businessDepartments: PublicDepartmentMetric[] = [
  { ...department, departmentLabel: 'Demo League / 产品部门A', avgScorePerParticipant: 130 },
  { ...department, departmentLabel: 'Demo League / 数据部门B', avgScorePerParticipant: 150 },
  { ...department, departmentLabel: 'Demo League / 工程部门C', avgScorePerParticipant: 120 },
  { ...department, departmentLabel: 'Demo League / 运营部门D', avgScorePerParticipant: 110 },
];

const payload: DashboardPayload = {
  visibility: 'full',
  generatedAt: '2026-07-17T10:52:23+08:00',
  updatedAtLabel: '2026-07-17 10:52 CST',
  snapshotId: '20260717T105223+0800',
  baselineSnapshotId: '20260716T105223+0800',
  baselineMode: 'previousCalendarDay',
  copy: {
    title: '赛事预测活动情报站',
    subtitle: '只读数据站',
    updateWindow: '每日刷新',
  },
  hero: {
    focusRank: 3,
    focusRankDelta: 5,
    focusTotalScore: 130,
    biggestRankDelta: 5,
    openMatchCount: 2,
    leaderboardCount: 70,
    departmentCount: 12,
  },
  leaderboard: [participant],
  topThree: eventLeaders,
  darkHorsesByRank: [participant],
  darkHorsesByScore: [participant],
  winRateLeaders: [participant],
  departmentMetrics: [department],
  departmentLevels: [
    {
      key: 'team',
      label: '团队',
      description: '团队口径',
      level: 4,
      rows: [department],
    },
    {
      key: 'department',
      label: '业务部门',
      description: '业务部门口径',
      level: 3,
      rows: businessDepartments,
    },
  ],
  openMatches: [],
  awards: { aiQuestionBonusLeaders: [] },
  methodology: { updateWindow: '每日刷新', notes: [] },
  privacy: {
    participantNameMode: 'nickname',
    departmentNameMode: 'departmentDisplay',
    ambiguousNicknameCount: 0,
    minimumDepartmentParticipants: 1,
  },
};

describe('share card model', () => {
  it('builds a participant card without putting the name in the filename or link', () => {
    const card = createShareCardModel(
      { kind: 'participant', row: participant, payload },
      'https://example.test/?name=花名A',
    );

    expect(card.title).toBe('花名A 本期战报');
    expect(card.highlight).toEqual({ label: '当前排名', value: '#3' });
    expect(card.filename).toBe('worldcup-rank-room-participant-20260717T105223+0800.png');
    expect(card.shareUrl).toBe('https://example.test/');
    expect(JSON.stringify(card)).not.toContain('employeeId');
  });

  it('ties a dark-horse card to the selected supported metric', () => {
    const card = createShareCardModel(
      { kind: 'darkHorse', row: participant, mode: 'rank', payload },
      'https://example.test/',
    );

    expect(card.eyebrow).toBe('今日黑马 · 排名跃升');
    expect(card.highlight).toEqual({ label: '排名跃升', value: '+5 位' });
    expect(card.subtitle).not.toContain('黑马指数');
  });

  it('uses the current department metric and rank in a department card', () => {
    const card = createShareCardModel(
      {
        kind: 'department',
        row: department,
        rank: 2,
        metric: 'avgScorePerParticipant',
        payload,
      },
      'https://example.test/',
    );

    expect(card.highlight).toEqual({ label: '部门排名', value: '#2' });
    expect(card.stats).toContainEqual({
      label: '参赛者人均分',
      value: '130 分',
      tone: 'accent',
    });
  });

  it('builds typed requests for every share entry point', () => {
    expect(createParticipantShareRequest(participant, payload)).toMatchObject({
      kind: 'participant',
      row: participant,
      payload,
    });
    expect(createDarkHorseShareRequest(participant, 'score', payload)).toMatchObject({
      kind: 'darkHorse',
      mode: 'score',
      row: participant,
      payload,
    });
    expect(
      createDepartmentShareRequest(department, 3, 'aiQuestionBonusSum', payload),
    ).toMatchObject({
      kind: 'department',
      rank: 3,
      metric: 'aiQuestionBonusSum',
      row: department,
      payload,
    });
  });

  it('builds an event card from only existing dashboard fields', () => {
    const card = createShareCardModel(
      createEventShareRequest({
        ...payload,
        openMatches: [
          {
            matchLabel: '日本 vs 哥斯达黎加',
            stage: '小组赛',
            status: '开放预测',
            kickoffLabel: '今日 20:00',
            deadlineLabel: '今日 18:00',
            submissionCount: 12,
          },
        ],
      }),
      'https://example.test/?event=all',
    );

    expect(card.kind).toBe('event');
    expect(card.eyebrow).toBe('2026 国际足球赛事（演示）');
    expect(card.title).toBe('竞猜赛事全景');
    expect(card.highlight).toEqual({ label: '开放预测', value: '2 场' });
    expect(card.stats).toContainEqual({ label: '在榜参赛者', value: '70 人', tone: 'accent' });
    expect(card.stats).toContainEqual({ label: '当前榜首', value: '花名A', tone: 'positive' });
    expect(card.eventDetails?.leaders).toEqual([
      { rank: 1, displayName: '花名A', teamLabel: '小团队A' },
      { rank: 2, displayName: '花名B', teamLabel: '团队待补充' },
      { rank: 3, displayName: '花名C', teamLabel: '小团队C' },
    ]);
    expect(card.eventDetails?.businessDepartments).toEqual([
      { rank: 1, departmentLabel: '数据部门B', averageScoreLabel: '150 分/人' },
      { rank: 2, departmentLabel: '产品部门A', averageScoreLabel: '130 分/人' },
      { rank: 3, departmentLabel: '工程部门C', averageScoreLabel: '120 分/人' },
    ]);
    expect(card.filename).toBe('worldcup-rank-room-event-20260717T105223+0800.png');
    expect(card.shareUrl).toBe('https://example.test/');
  });

  it('uses neutral event fallbacks instead of inventing schedule or leader data', () => {
    const card = createShareCardModel(
      createEventShareRequest({ ...payload, topThree: [], openMatches: [] }),
      'https://example.test/',
    );

    expect(card.stats).toContainEqual({ label: '当前榜首', value: '榜单等待更新', tone: 'neutral' });
    expect(card.stats).toContainEqual({ label: '下一场', value: '赛程等待更新', tone: 'neutral' });
    expect(JSON.stringify(card)).not.toContain('bono-wechat-qr');
  });
});
