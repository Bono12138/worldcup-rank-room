import type {
  BaselineMode,
  DashboardPayload,
  DashboardVisibility,
  MethodologyNotes,
  PublicAwardLeader,
  PublicBestAiEntry,
  PublicDepartmentLevel,
  PublicDepartmentMetric,
  PublicOpenMatch,
  PublicRankingRow,
} from '../lib/dashboardView';

type PublicResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

type Fetcher = (input: string) => Promise<PublicResponse>;

type PublicManifestPrivacy = Omit<
  DashboardPayload['privacy'],
  'minimumDepartmentParticipants'
> & {
  minimumDepartmentParticipants?: number;
};

type PublicManifest = {
  schemaVersion: number;
  visibility?: DashboardVisibility;
  generatedAt: string;
  updatedAtLabel: string;
  snapshotId: string;
  baselineSnapshotId: string;
  baselineMode?: BaselineMode;
  datasets: {
    overview: string;
    leaderboard: string;
    darkHorses: string;
    departments: string;
    matches: string;
    awards: string;
    methodology: string;
  };
  privacy: PublicManifestPrivacy;
};

type OverviewDataset = {
  copy: DashboardPayload['copy'];
  hero: DashboardPayload['hero'];
  topThree: PublicRankingRow[];
};

type LeaderboardDataset = {
  rows: PublicRankingRow[];
  winRateLeaders: PublicRankingRow[];
};

type DarkHorseDataset = {
  byRank: PublicRankingRow[];
  byScore: PublicRankingRow[];
};

type DepartmentDataset = {
  rows?: PublicDepartmentMetric[];
  // The checked-in demo keeps all datasets in one JSON fixture to make its fictional nature obvious.
  rowsByDepartment?: PublicDepartmentMetric[];
  levels?: PublicDepartmentLevel[];
};

type MatchesDataset = {
  openMatches: PublicOpenMatch[];
};

type AwardsDataset = {
  downloadsEnabled?: boolean;
  bestAiEntries?: PublicBestAiEntry[];
  aiQuestionBonusLeaders: PublicAwardLeader[];
};

type LoadDashboardOptions = {
  baseUrl?: string;
  fetcher?: Fetcher;
};

const FORBIDDEN_PUBLIC_TOKENS = [
  'Internal_ID',
  'Employee_Code',
  'Department_Path',
  'sourceName',
  'sourceDepartment',
  '_sourceDepartment',
  'employeeId',
  '"Nickname"',
  'matchId',
  'downloadUrl',
  'rawApiResponse',
  'cookie',
  'token',
];

export async function loadDashboardData({
  baseUrl = '/data',
  fetcher = window.fetch.bind(window) as Fetcher,
}: LoadDashboardOptions = {}): Promise<DashboardPayload> {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');
  const manifest = await fetchJson<PublicManifest>(`${normalizedBaseUrl}/manifest.json`, fetcher);

  const [
    overview,
    leaderboard,
    darkHorses,
    departments,
    matches,
    awards,
    methodology,
  ] = await Promise.all([
    fetchDataset<OverviewDataset>(normalizedBaseUrl, manifest.datasets.overview, fetcher),
    fetchDataset<LeaderboardDataset>(normalizedBaseUrl, manifest.datasets.leaderboard, fetcher),
    fetchDataset<DarkHorseDataset>(normalizedBaseUrl, manifest.datasets.darkHorses, fetcher),
    fetchDataset<DepartmentDataset>(normalizedBaseUrl, manifest.datasets.departments, fetcher),
    fetchDataset<MatchesDataset>(normalizedBaseUrl, manifest.datasets.matches, fetcher),
    fetchDataset<AwardsDataset>(normalizedBaseUrl, manifest.datasets.awards, fetcher),
    fetchDataset<MethodologyNotes>(normalizedBaseUrl, manifest.datasets.methodology, fetcher),
  ]);
  const privacy = normalizePrivacy(manifest.privacy);

  const payload: DashboardPayload = {
    visibility: manifest.visibility ?? 'public',
    generatedAt: manifest.generatedAt,
    updatedAtLabel: manifest.updatedAtLabel,
    snapshotId: manifest.snapshotId,
    baselineSnapshotId: manifest.baselineSnapshotId,
    baselineMode: manifest.baselineMode ?? 'previousSnapshot',
    copy: overview.copy,
    hero: overview.hero,
    leaderboard: leaderboard.rows,
    topThree: overview.topThree,
    darkHorsesByRank: darkHorses.byRank,
    darkHorsesByScore: darkHorses.byScore,
    winRateLeaders: leaderboard.winRateLeaders,
    departmentMetrics: departments.rowsByDepartment ?? departments.rows ?? [],
    departmentLevels: departments.levels ?? [
      {
        key: 'department',
        label: '部门',
        description: '默认部门口径',
        level: 3,
        minParticipantCount: privacy.minimumDepartmentParticipants,
        rows: departments.rowsByDepartment ?? departments.rows ?? [],
      },
    ],
    openMatches: matches.openMatches,
    awards,
    methodology,
    privacy,
  };

  assertPublicSafe(payload);
  return payload;
}

function normalizePrivacy(privacy: PublicManifestPrivacy): DashboardPayload['privacy'] {
  return {
    participantNameMode: privacy.participantNameMode,
    departmentNameMode: privacy.departmentNameMode,
    ambiguousNicknameCount: privacy.ambiguousNicknameCount,
    minimumDepartmentParticipants: privacy.minimumDepartmentParticipants ?? 1,
    ...(privacy.accessBoundary ? { accessBoundary: privacy.accessBoundary } : {}),
  };
}

async function fetchDataset<T>(baseUrl: string, file: string, fetcher: Fetcher): Promise<T> {
  if (file.includes('..') || file.startsWith('/') || file.startsWith('http')) {
    throw new Error(`Invalid public data reference: ${file}`);
  }
  return fetchJson<T>(`${baseUrl}/${file}`, fetcher);
}

async function fetchJson<T>(url: string, fetcher: Fetcher): Promise<T> {
  const response = await fetcher(url);
  if (!response.ok) {
    throw new Error(`Unable to load ${url}: HTTP ${response.status}`);
  }
  const value = await response.json();
  assertPublicSafe(value);
  return value as T;
}

function assertPublicSafe(value: unknown): void {
  const text = JSON.stringify(value);
  const found = FORBIDDEN_PUBLIC_TOKENS.find((token) => text.includes(token));
  if (found) {
    throw new Error(`Public data contains forbidden token: ${found}`);
  }
}
