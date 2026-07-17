import {
  type DashboardPayload,
  type DarkHorseMode,
  type DepartmentMetricKey,
  type PublicDepartmentMetric,
  type PublicRankingRow,
  departmentMetricValue,
  departmentShortLabel,
  formatPercent,
  formatSignedInteger,
} from '../lib/dashboardView';

export type ShareCardKind = 'participant' | 'darkHorse' | 'department' | 'event';

export type ShareCardStat = {
  label: string;
  value: string;
  tone?: 'accent' | 'positive' | 'neutral';
};

export type EventShareDetail = {
  leaders: Array<{ rank: number; displayName: string; teamLabel: string }>;
  businessDepartments: Array<{
    rank: number;
    departmentLabel: string;
    averageScoreLabel: string;
  }>;
};

export type ShareCardModel = {
  kind: ShareCardKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  highlight: { label: string; value: string };
  stats: ShareCardStat[];
  snapshotLabel: string;
  visibility: DashboardPayload['visibility'];
  filename: string;
  shareText: string;
  shareUrl: string;
  eventDetails?: EventShareDetail;
};

export type ShareCardRequest =
  | { kind: 'participant'; row: PublicRankingRow; payload: DashboardPayload }
  | {
      kind: 'darkHorse';
      row: PublicRankingRow;
      mode: DarkHorseMode;
      payload: DashboardPayload;
    }
  | {
      kind: 'department';
      row: PublicDepartmentMetric;
      rank: number;
      metric: DepartmentMetricKey;
      payload: DashboardPayload;
    }
  | { kind: 'event'; payload: DashboardPayload };

const departmentMetricLabels: Record<DepartmentMetricKey, string> = {
  participantCount: '参赛人数',
  totalScoreSum: '总贡献分',
  avgScorePerParticipant: '参赛者人均分',
  departmentWinRate: '团队命中/提交参考',
  avgSubmissionPerParticipant: '提交投入参考',
  aiQuestionBonusSum: 'AI 加分贡献',
};

export function createParticipantShareRequest(
  row: PublicRankingRow,
  payload: DashboardPayload,
): ShareCardRequest {
  return { kind: 'participant', row, payload };
}

export function createDarkHorseShareRequest(
  row: PublicRankingRow,
  mode: DarkHorseMode,
  payload: DashboardPayload,
): ShareCardRequest {
  return { kind: 'darkHorse', row, mode, payload };
}

export function createDepartmentShareRequest(
  row: PublicDepartmentMetric,
  rank: number,
  metric: DepartmentMetricKey,
  payload: DashboardPayload,
): ShareCardRequest {
  return { kind: 'department', row, rank, metric, payload };
}

export function createEventShareRequest(payload: DashboardPayload): ShareCardRequest {
  return { kind: 'event', payload };
}

export function createShareCardModel(request: ShareCardRequest, siteUrl: string): ShareCardModel {
  const common = commonCardFields(request.kind, request.payload, siteUrl);

  if (request.kind === 'event') {
    const { payload } = request;
    const leader = payload.topThree[0];
    const nextMatch = payload.openMatches[0];
    const businessRows = payload.departmentLevels.find((level) => level.key === 'department')?.rows ?? [];
    const eventDetails: EventShareDetail = {
      leaders: payload.topThree.slice(0, 3).map((row) => ({
        rank: row.rank,
        displayName: row.displayName,
        teamLabel: row.departmentLabel ? departmentShortLabel(row.departmentLabel) : '团队待补充',
      })),
      businessDepartments: [...businessRows]
        .sort(
          (left, right) =>
            right.avgScorePerParticipant - left.avgScorePerParticipant ||
            left.departmentLabel.localeCompare(right.departmentLabel, 'zh-CN'),
        )
        .slice(0, 3)
        .map((row, index) => ({
          rank: index + 1,
          departmentLabel: departmentShortLabel(row.departmentLabel),
          averageScoreLabel: `${formatNumber(row.avgScorePerParticipant)} 分/人`,
        })),
    };
    return {
      ...common,
      eyebrow: '2026 国际足球赛事（演示）',
      title: '竞猜赛事全景',
      subtitle: '总榜前三、示例团队人均得分 TOP3 与赛程快照',
      highlight: { label: '开放预测', value: `${payload.hero.openMatchCount} 场` },
      stats: [
        { label: '在榜参赛者', value: `${payload.hero.leaderboardCount} 人`, tone: 'accent' },
        { label: '部门战队', value: `${payload.hero.departmentCount} 个`, tone: 'neutral' },
        {
          label: '当前榜首',
          value: leader?.displayName ?? '榜单等待更新',
          tone: leader ? 'positive' : 'neutral',
        },
        {
          label: '下一场',
          value: nextMatch ? compactEventMatchLabel(nextMatch.matchLabel) : '赛程等待更新',
          tone: nextMatch ? 'positive' : 'neutral',
        },
      ],
      eventDetails,
      shareText: `国际足球赛事榜单演示｜${common.snapshotLabel}`,
    };
  }

  if (request.kind === 'participant') {
    const { row } = request;
    const title = `${row.displayName} 本期战报`;
    return {
      ...common,
      eyebrow: '个人战报',
      title,
      subtitle: '赛事预测情报站 · 当前数据快照',
      highlight: { label: '当前排名', value: `#${row.rank}` },
      stats: [
        { label: '累计积分', value: `${formatNumber(row.totalScore)} 分`, tone: 'accent' },
        { label: '排名变化', value: `${formatSignedInteger(row.rankDelta)} 位`, tone: 'positive' },
        { label: '本期增分', value: `${formatSignedInteger(row.scoreDelta)} 分`, tone: 'positive' },
        { label: 'AI 加分', value: `${formatNumber(row.aiQuestionBonus)} 分`, tone: 'neutral' },
      ],
      shareText: `${title}｜${common.snapshotLabel}`,
    };
  }

  if (request.kind === 'darkHorse') {
    const { mode, row } = request;
    const isRankMode = mode === 'rank';
    const title = `${row.displayName} 黑马战报`;
    return {
      ...common,
      eyebrow: isRankMode ? '今日黑马 · 排名跃升' : '今日黑马 · 积分增长',
      title,
      subtitle: isRankMode
        ? `当前排名 #${row.rank} · 上期排名 #${row.previousRank}`
        : `当前积分 ${formatNumber(row.totalScore)} 分 · 本期表现`,
      highlight: isRankMode
        ? { label: '排名跃升', value: `${formatSignedInteger(row.rankDelta)} 位` }
        : { label: '积分增长', value: `${formatSignedInteger(row.scoreDelta)} 分` },
      stats: [
        { label: '当前排名', value: `#${row.rank}`, tone: 'accent' },
        { label: '累计积分', value: `${formatNumber(row.totalScore)} 分`, tone: 'neutral' },
        { label: '本期增分', value: `${formatSignedInteger(row.scoreDelta)} 分`, tone: 'positive' },
        { label: 'AI 加分', value: `${formatNumber(row.aiQuestionBonus)} 分`, tone: 'neutral' },
      ],
      shareText: `${title}｜${common.snapshotLabel}`,
    };
  }

  const { metric, rank, row } = request;
  const title = `${departmentShortLabel(row.departmentLabel)} 部门战队卡`;
  return {
    ...common,
    eyebrow: '部门战队',
    title,
    subtitle: `当前指标：${departmentMetricLabels[metric]}`,
    highlight: { label: '部门排名', value: `#${rank}` },
    stats: departmentStats(row, metric),
    shareText: `${title}｜${common.snapshotLabel}`,
  };
}

function commonCardFields(
  kind: ShareCardKind,
  payload: DashboardPayload,
  siteUrl: string,
): Pick<ShareCardModel, 'kind' | 'snapshotLabel' | 'visibility' | 'filename' | 'shareUrl'> {
  return {
    kind,
    snapshotLabel: `数据更新：${payload.updatedAtLabel}`,
    visibility: payload.visibility,
    filename: ['worldcup-rank-room', kind, payload.snapshotId].join('-') + '.png',
    shareUrl: new URL(siteUrl).origin + '/',
  };
}

function departmentStats(row: PublicDepartmentMetric, metric: DepartmentMetricKey): ShareCardStat[] {
  const stats: Array<ShareCardStat & { key: DepartmentMetricKey }> = [
    {
      key: metric,
      label: departmentMetricLabels[metric],
      value: formatDepartmentMetric(row, metric),
      tone: 'accent',
    },
    {
      key: 'participantCount',
      label: departmentMetricLabels.participantCount,
      value: formatDepartmentMetric(row, 'participantCount'),
      tone: 'neutral',
    },
    {
      key: 'totalScoreSum',
      label: departmentMetricLabels.totalScoreSum,
      value: formatDepartmentMetric(row, 'totalScoreSum'),
      tone: 'neutral',
    },
    {
      key: 'departmentWinRate',
      label: departmentMetricLabels.departmentWinRate,
      value: formatDepartmentMetric(row, 'departmentWinRate'),
      tone: 'positive',
    },
    {
      key: 'aiQuestionBonusSum',
      label: departmentMetricLabels.aiQuestionBonusSum,
      value: formatDepartmentMetric(row, 'aiQuestionBonusSum'),
      tone: 'neutral',
    },
  ];

  const seen = new Set<DepartmentMetricKey>();
  return stats
    .filter((stat) => {
      if (seen.has(stat.key)) {
        return false;
      }
      seen.add(stat.key);
      return true;
    })
    .slice(0, 4)
    .map(({ key: _key, ...stat }) => stat);
}

function formatDepartmentMetric(row: PublicDepartmentMetric, metric: DepartmentMetricKey): string {
  const value = departmentMetricValue(row, metric);
  if (metric === 'participantCount') {
    return `${formatNumber(value)} 人`;
  }
  if (metric === 'departmentWinRate') {
    return formatPercent(value);
  }
  if (metric === 'avgSubmissionPerParticipant') {
    return `${formatNumber(value)} 次/人`;
  }
  return `${formatNumber(value)} 分`;
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}

function compactEventMatchLabel(label: string): string {
  const characters = Array.from(label.trim());
  return characters.length > 16 ? `${characters.slice(0, 16).join('')}…` : characters.join('');
}
