import { flagAssetByIso2 } from './flagAssets';

export type PublicRankingRow = {
  displayName: string;
  departmentLabel?: string;
  rank: number;
  previousRank: number;
  rankDelta: number;
  totalScore: number;
  scoreDelta: number;
  correctCount: number;
  correctDelta: number;
  submissionCount: number;
  submissionDelta: number;
  winRate: number;
  predictionScore: number;
  aiQuestionBonus: number;
};

export type PublicDepartmentMetric = {
  departmentLabel: string;
  participantCount: number;
  totalScoreSum: number;
  avgScorePerParticipant: number;
  submissionCountSum: number;
  avgSubmissionPerParticipant: number;
  correctCountSum: number;
  avgCorrectPerParticipant: number;
  aiQuestionBonusSum: number;
  aiBonusParticipantCount: number;
  participants?: PublicDepartmentParticipant[];
};

export type PublicDepartmentParticipant = {
  displayName: string;
  rank: number;
  totalScore: number;
  predictionScore: number;
  aiQuestionBonus: number;
  correctCount: number;
  submissionCount: number;
  winRate: number;
};

export type PublicDepartmentLevel = {
  key: 'division' | 'department' | 'team';
  label: string;
  description: string;
  level: number;
  minParticipantCount?: number;
  rows: PublicDepartmentMetric[];
};

export type PublicOpenMatch = {
  matchLabel: string;
  stage: string;
  status: string;
  kickoffLabel: string;
  deadlineLabel: string;
  submissionCount: number;
};

export type PublicBestAiEntry = {
  displayName: string;
  departmentLabel?: string;
  matchLabel: string;
  predictionLabel: string;
  submittedAtLabel: string;
  availabilityLabel: string;
  downloadsEnabled: boolean;
};

export type PublicAwardLeader = Pick<
  PublicRankingRow,
  'displayName' | 'departmentLabel' | 'rank' | 'totalScore' | 'predictionScore' | 'aiQuestionBonus'
>;

export type CountryFlag = {
  name: string;
  iso2: string;
  iso3: string;
  src: string;
};

export type DepartmentToneKind =
  | 'risk'
  | 'technology'
  | 'finance'
  | 'project'
  | 'operations'
  | 'product'
  | 'people'
  | 'default';

export type DepartmentColorKey =
  | 'risk'
  | 'blue'
  | 'cyan'
  | 'green'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'teal'
  | 'sky'
  | 'emerald'
  | 'purple'
  | 'gold'
  | 'magenta'
  | 'navy'
  | 'mint'
  | 'copper'
  | 'lime';

export type DepartmentAccent = {
  color: string;
  soft: string;
};

export type DashboardVisibility = 'public' | 'internal' | 'full';
export type BaselineMode =
  | 'officialPreviousSnapshot'
  | 'lastOfficialScoreChange'
  | 'previousCalendarDay'
  | 'previousAvailableDay'
  | 'previousSnapshot'
  | 'apiHistory'
  | 'sameSnapshot';

export type MethodologyNotes = {
  visibility?: DashboardVisibility;
  baselineMode?: BaselineMode;
  updateWindow: string;
  activityIntro?: string;
  scoringRules?: string[];
  metricDefinitions?: Array<{ label: string; formula: string }>;
  author?: {
    name: string;
    alias: string;
    department: string;
    contact: string;
  };
  feedback?: {
    primaryChannel: string;
    contactName: string;
    contactAlias: string;
    suggestedTemplate: string;
  };
  notes: string[];
  winRateMinimumSubmissions?: number;
  minimumDepartmentParticipants?: number;
  participantNameMode?: 'pseudonymized' | 'nickname';
  departmentNameMode?: 'pseudonymized' | 'departmentDisplay';
  ambiguousNicknameCount?: number;
  snapshotId?: string;
  baselineSnapshotId?: string;
  updatedAtLabel?: string;
};

export type DashboardPayload = {
  visibility: DashboardVisibility;
  generatedAt: string;
  updatedAtLabel: string;
  snapshotId: string;
  baselineSnapshotId: string;
  baselineMode: BaselineMode;
  copy: {
    title: string;
    subtitle: string;
    updateWindow: string;
    activityIntro?: string;
    scoringRules?: string[];
  };
  hero: {
    focusRank: number;
    focusRankDelta: number;
    focusTotalScore: number;
    biggestRankDelta: number;
    openMatchCount: number;
    leaderboardCount: number;
    departmentCount: number;
  };
  leaderboard: PublicRankingRow[];
  topThree: PublicRankingRow[];
  darkHorsesByRank: PublicRankingRow[];
  darkHorsesByScore: PublicRankingRow[];
  winRateLeaders: PublicRankingRow[];
  departmentMetrics: PublicDepartmentMetric[];
  departmentLevels: PublicDepartmentLevel[];
  openMatches: PublicOpenMatch[];
  awards: {
    downloadsEnabled?: boolean;
    bestAiEntries?: PublicBestAiEntry[];
    aiQuestionBonusLeaders: PublicAwardLeader[];
  };
  methodology: MethodologyNotes;
  privacy: {
    participantNameMode: 'pseudonymized' | 'nickname';
    departmentNameMode: 'pseudonymized' | 'departmentDisplay';
    ambiguousNicknameCount: number;
    minimumDepartmentParticipants: number;
    accessBoundary?: 'public-anonymous' | 'company-network' | 'public-full';
  };
};

export type DarkHorseMode = 'rank' | 'score';

export type SiteMastheadCopy = {
  title: string;
  description: string;
  primaryAction: string;
  secondaryAction: string;
};

export type SitePageKey =
  | 'overview'
  | 'leaderboard'
  | 'darkHorses'
  | 'departments'
  | 'matches'
  | 'awards'
  | 'feedback';

export type SiteNavigationSection = {
  title: string;
  items: Array<{
    key: SitePageKey;
    label: string;
    shortLabel: string;
  }>;
};

export type SiteFooterCopy = {
  text: string;
  profileUrl: string;
  issueUrl: string;
};

export type SiteFeedbackCopy = {
  reportTitle: string;
  quickActionLabel: string;
  copyOnlyLabel: string;
  issueUrl: string;
  afterOpenGuide: string;
  reportTypes: string[];
  templateFields: string[];
};

export type DepartmentMetricKey =
  | 'participantCount'
  | 'totalScoreSum'
  | 'avgScorePerParticipant'
  | 'departmentWinRate'
  | 'avgSubmissionPerParticipant'
  | 'aiQuestionBonusSum';

export type DepartmentLevelKey = PublicDepartmentLevel['key'];

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function siteMastheadCopy(_payload: DashboardPayload): SiteMastheadCopy {
  return {
    title: 'Tournament Rank Room',
    description: '一个可复用、默认脱敏的赛事预测榜单前端参考实现。',
    primaryAction: '示例赛程',
    secondaryAction: '总积分榜',
  };
}

export function siteNavigationSections(): SiteNavigationSection[] {
  return [
    {
      title: '总览',
      items: [{ key: 'overview', label: '活动总览', shortLabel: '总览' }],
    },
    {
      title: '个人榜单',
      items: [
        { key: 'leaderboard', label: '总积分榜', shortLabel: '总积分' },
        { key: 'darkHorses', label: '黑马变化榜', shortLabel: '黑马变化' },
      ],
    },
    {
      title: '团队对比',
      items: [{ key: 'departments', label: '部门战队榜', shortLabel: '部门' }],
    },
    {
      title: '活动信息',
      items: [
        { key: 'matches', label: '开放比赛', shortLabel: '比赛' },
        { key: 'awards', label: '最佳 AI 提问', shortLabel: 'AI 提问' },
      ],
    },
    {
      title: '反馈',
      items: [{ key: 'feedback', label: '问题反馈与联系作者', shortLabel: '反馈与联系' }],
    },
  ];
}

export function siteFooterCopy(): SiteFooterCopy {
  return {
    text: 'Tournament Rank Room · Open-source reference implementation by Bono Ackerman',
    profileUrl: 'https://github.com/Bono12138',
    issueUrl: 'https://github.com/Bono12138/worldcup-rank-room/issues/new/choose',
  };
}

export function siteFeedbackCopy(): SiteFeedbackCopy {
  const footer = siteFooterCopy();

  return {
    reportTitle: '问题与建议上报',
    quickActionLabel: '复制模板并前往 GitHub Issues',
    copyOnlyLabel: '只复制模板',
    issueUrl: footer.issueUrl,
    afterOpenGuide: '复制模板后，在 GitHub Issues 附上截图、页面位置、问题类型和你期望看到的结果。',
    reportTypes: ['数据错误', '页面显示', '功能建议', '内容补充', '其他'],
    templateFields: ['问题类型', '页面位置', '看到的问题', '期望结果', '截图', '发生时间'],
  };
}

export function formatSignedInteger(value: number): string {
  if (value > 0) {
    return `+${value}`;
  }
  return `${value}`;
}

export function movementTone(value: number): 'up' | 'down' | 'flat' {
  if (value > 0) {
    return 'up';
  }
  if (value < 0) {
    return 'down';
  }
  return 'flat';
}

export function rowsForDarkHorseMode(
  payload: DashboardPayload,
  mode: DarkHorseMode,
): PublicRankingRow[] {
  return mode === 'rank' ? payload.darkHorsesByRank : payload.darkHorsesByScore;
}

export function sortedDepartmentsForMetric(
  rows: PublicDepartmentMetric[],
  metric: DepartmentMetricKey,
): PublicDepartmentMetric[] {
  return [...rows].sort(
    (a, b) =>
      departmentMetricValue(b, metric) - departmentMetricValue(a, metric) ||
      b.participantCount - a.participantCount ||
      a.departmentLabel.localeCompare(b.departmentLabel, 'zh-Hans-CN'),
  );
}

export function departmentMetricValue(
  row: PublicDepartmentMetric,
  metric: DepartmentMetricKey,
): number {
  if (metric === 'departmentWinRate') {
    return row.submissionCountSum ? row.correctCountSum / row.submissionCountSum : 0;
  }
  return row[metric];
}

export function topTiedRowsByMetric(
  rows: PublicRankingRow[],
  metric: 'rankDelta' | 'scoreDelta',
): PublicRankingRow[] {
  if (!rows.length) {
    return [];
  }
  const topValue = rows[0][metric];
  return rows.filter((row) => row[metric] === topValue);
}

export function departmentShortLabel(label: string): string {
  const parts = label
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? label;
}

export function departmentParentLabel(label: string): string {
  const parts = label
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return '';
  }
  return parts.slice(0, -1).join(' / ');
}

export function departmentToneKind(label: string): DepartmentToneKind {
  if (/风险|内控|审计/.test(label)) {
    return 'risk';
  }
  if (/金融|投融资|财务/.test(label)) {
    return 'finance';
  }
  if (/技术|信息安全|平台/.test(label)) {
    return 'technology';
  }
  if (/项目|冰火|NEO/.test(label)) {
    return 'project';
  }
  if (/运营|客服/.test(label)) {
    return 'operations';
  }
  if (/产品/.test(label)) {
    return 'product';
  }
  if (/人力|行政/.test(label)) {
    return 'people';
  }
  return 'default';
}

const departmentColorKeys: DepartmentColorKey[] = [
  'blue',
  'cyan',
  'green',
  'violet',
  'amber',
  'rose',
  'indigo',
  'teal',
  'sky',
  'emerald',
  'purple',
  'gold',
  'magenta',
  'navy',
  'mint',
  'copper',
  'lime',
];

const departmentColorKeysByTone: Record<Exclude<DepartmentToneKind, 'risk'>, DepartmentColorKey[]> = {
  technology: ['blue', 'sky', 'cyan', 'indigo', 'navy', 'teal', 'purple', 'mint'],
  finance: ['green', 'emerald', 'gold', 'teal', 'lime', 'copper', 'blue', 'amber'],
  project: ['violet', 'amber', 'rose', 'magenta', 'copper', 'gold', 'indigo', 'sky'],
  operations: ['teal', 'green', 'mint', 'cyan', 'gold', 'lime', 'sky', 'emerald'],
  product: ['purple', 'magenta', 'rose', 'violet', 'blue', 'sky', 'amber', 'indigo'],
  people: ['rose', 'gold', 'amber', 'lime', 'mint', 'copper', 'purple', 'green'],
  default: departmentColorKeys,
};

const departmentAccentColors = [
  '#2868f0',
  '#0b8494',
  '#17835b',
  '#7352d6',
  '#c98313',
  '#b3487a',
  '#4357c9',
  '#067e9a',
  '#2477a8',
  '#0f7d69',
  '#8651b8',
  '#b88414',
  '#b1448d',
  '#2d5b92',
  '#278269',
  '#b45f2a',
  '#6f8b19',
  '#8a5cf6',
  '#0f766e',
  '#ca8a04',
  '#2563eb',
  '#a855f7',
  '#0891b2',
  '#16a34a',
  '#d97706',
  '#db2777',
  '#4f46e5',
  '#059669',
  '#7c3aed',
  '#0369a1',
  '#65a30d',
  '#c2410c',
  '#9333ea',
  '#0284c7',
  '#15803d',
  '#be123c',
];

const comprehensiveRiskRed = '#cf2f2f';

export function departmentColorKey(label: string): DepartmentColorKey {
  const tone = departmentToneKind(label);
  if (tone === 'risk') {
    return tone;
  }
  const colorKeys = departmentColorKeysByTone[tone];
  const normalizedLabel = normalizedDepartmentLabel(label);
  return colorKeys[hashStableString(normalizedLabel) % colorKeys.length];
}

export function departmentAccentMap(labels: string[]): Record<string, DepartmentAccent> {
  const uniqueLabels = [...new Set(labels.filter(Boolean))];
  const accents: Record<string, DepartmentAccent> = {};
  const usedColors = new Set<string>();
  const sortedLabels = [...uniqueLabels].sort((left, right) => {
    const leftPriority = departmentAccentPriority(left);
    const rightPriority = departmentAccentPriority(right);
    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }
    return left.localeCompare(right, 'zh-Hans-CN');
  });

  for (const label of sortedLabels) {
    const anchorColor = departmentAnchorColor(label);
    if (anchorColor && !usedColors.has(anchorColor)) {
      accents[label] = departmentAccent(anchorColor);
      usedColors.add(anchorColor);
      continue;
    }

    const startIndex = hashStableString(normalizedDepartmentLabel(label)) % departmentAccentColors.length;
    const color = firstUnusedDepartmentColor(startIndex, usedColors, label);
    accents[label] = departmentAccent(color);
    usedColors.add(color);
  }

  return accents;
}

export function departmentAccentMapForPayload(payload: DashboardPayload): Record<string, DepartmentAccent> {
  const labels = new Set<string>();
  const addLabel = (label?: string) => {
    if (label) {
      labels.add(label);
    }
  };
  const addRankingRows = (rows: Array<{ departmentLabel?: string }>) => {
    rows.forEach((row) => addLabel(row.departmentLabel));
  };

  payload.departmentMetrics.forEach((row) => addLabel(row.departmentLabel));
  payload.departmentLevels.forEach((level) => {
    level.rows.forEach((row) => addLabel(row.departmentLabel));
  });
  addRankingRows(payload.leaderboard);
  addRankingRows(payload.topThree);
  addRankingRows(payload.darkHorsesByRank);
  addRankingRows(payload.darkHorsesByScore);
  addRankingRows(payload.winRateLeaders);
  addRankingRows(payload.awards.aiQuestionBonusLeaders);
  payload.awards.bestAiEntries?.forEach((entry) => addLabel(entry.departmentLabel));

  return departmentAccentMap([...labels]);
}

function departmentAccentPriority(label: string): number {
  return departmentAnchorColor(label) ? 0 : 1;
}

function departmentAnchorColor(label: string): string | null {
  const shortLabel = departmentShortLabel(label);
  if (shortLabel === '全面风险管理组') {
    return comprehensiveRiskRed;
  }
  if (shortLabel === '风险管理部') {
    return '#b91c1c';
  }
  return null;
}

function firstUnusedDepartmentColor(startIndex: number, usedColors: Set<string>, label: string): string {
  for (let offset = 0; offset < departmentAccentColors.length; offset += 1) {
    const color = departmentAccentColors[(startIndex + offset) % departmentAccentColors.length];
    if (!usedColors.has(color)) {
      return color;
    }
  }
  const hue = (hashStableString(normalizedDepartmentLabel(label)) + usedColors.size * 137) % 360;
  return `hsl(${hue} 68% 43%)`;
}

function departmentAccent(color: string): DepartmentAccent {
  return {
    color,
    soft: color.startsWith('#') ? hexToRgba(color, 0.12) : color.replace(')', ' / 0.12)'),
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function normalizedDepartmentLabel(label: string): string {
  return label
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .join('/');
}

function hashStableString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function countryFlagsForMatch(matchLabel: string): CountryFlag[] {
  const [home, away] = matchLabel.split(/\s+vs\s+/i);
  return [countryFlagForTeam(home), countryFlagForTeam(away)].filter(
    (country): country is CountryFlag => Boolean(country),
  );
}

export function countryFlagForTeam(teamName = ''): CountryFlag | null {
  const normalized = teamName.trim();
  const flagMap: Record<string, Omit<CountryFlag, 'src'>> = {
    中国: { name: '中国', iso2: 'cn', iso3: 'CHN' },
    日本: { name: '日本', iso2: 'jp', iso3: 'JPN' },
    韩国: { name: '韩国', iso2: 'kr', iso3: 'KOR' },
    美国: { name: '美国', iso2: 'us', iso3: 'USA' },
    墨西哥: { name: '墨西哥', iso2: 'mx', iso3: 'MEX' },
    加拿大: { name: '加拿大', iso2: 'ca', iso3: 'CAN' },
    巴西: { name: '巴西', iso2: 'br', iso3: 'BRA' },
    阿根廷: { name: '阿根廷', iso2: 'ar', iso3: 'ARG' },
    乌拉圭: { name: '乌拉圭', iso2: 'uy', iso3: 'URU' },
    哥伦比亚: { name: '哥伦比亚', iso2: 'co', iso3: 'COL' },
    智利: { name: '智利', iso2: 'cl', iso3: 'CHI' },
    巴拉圭: { name: '巴拉圭', iso2: 'py', iso3: 'PAR' },
    西班牙: { name: '西班牙', iso2: 'es', iso3: 'ESP' },
    葡萄牙: { name: '葡萄牙', iso2: 'pt', iso3: 'POR' },
    法国: { name: '法国', iso2: 'fr', iso3: 'FRA' },
    德国: { name: '德国', iso2: 'de', iso3: 'GER' },
    英格兰: { name: '英格兰', iso2: 'gb-eng', iso3: 'ENG' },
    意大利: { name: '意大利', iso2: 'it', iso3: 'ITA' },
    荷兰: { name: '荷兰', iso2: 'nl', iso3: 'NED' },
    比利时: { name: '比利时', iso2: 'be', iso3: 'BEL' },
    克罗地亚: { name: '克罗地亚', iso2: 'hr', iso3: 'CRO' },
    奥地利: { name: '奥地利', iso2: 'at', iso3: 'AUT' },
    瑞士: { name: '瑞士', iso2: 'ch', iso3: 'SUI' },
    丹麦: { name: '丹麦', iso2: 'dk', iso3: 'DEN' },
    挪威: { name: '挪威', iso2: 'no', iso3: 'NOR' },
    瑞典: { name: '瑞典', iso2: 'se', iso3: 'SWE' },
    波兰: { name: '波兰', iso2: 'pl', iso3: 'POL' },
    捷克: { name: '捷克', iso2: 'cz', iso3: 'CZE' },
    摩洛哥: { name: '摩洛哥', iso2: 'ma', iso3: 'MAR' },
    阿尔及利亚: { name: '阿尔及利亚', iso2: 'dz', iso3: 'ALG' },
    埃及: { name: '埃及', iso2: 'eg', iso3: 'EGY' },
    尼日利亚: { name: '尼日利亚', iso2: 'ng', iso3: 'NGA' },
    塞内加尔: { name: '塞内加尔', iso2: 'sn', iso3: 'SEN' },
    加纳: { name: '加纳', iso2: 'gh', iso3: 'GHA' },
    佛得角: { name: '佛得角', iso2: 'cv', iso3: 'CPV' },
    澳大利亚: { name: '澳大利亚', iso2: 'au', iso3: 'AUS' },
    新西兰: { name: '新西兰', iso2: 'nz', iso3: 'NZL' },
  };
  const country = flagMap[normalized];
  if (!country) {
    return null;
  }
  return { ...country, src: flagAssetByIso2[country.iso2] };
}
