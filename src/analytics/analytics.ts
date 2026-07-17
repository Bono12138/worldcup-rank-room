export const ANALYTICS_EVENT_NAMES = [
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
] as const;

type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];
type AnalyticsValue = string | number | boolean;
type AnalyticsProps = Record<string, AnalyticsValue>;
type AnalyticsSink = (event: AnalyticsEventName, props: AnalyticsProps) => void;

type AnalyticsOptions = {
  enabled: boolean;
  sink?: AnalyticsSink;
};

const EVENT_NAME_SET = new Set<string>(ANALYTICS_EVENT_NAMES);

const ALLOWED_KEYS = new Set([
  'page',
  'from',
  'to',
  'tab',
  'metric',
  'action',
  'component',
  'channel',
  'cardKind',
  'shareMethod',
  'snapshotId',
  'schemaVersion',
  'leaderboardBucket',
  'departmentBucket',
  'openMatchBucket',
  'participantBucket',
  'datasetAgeBucket',
  'reason',
]);

const ALLOWED_STRING_VALUES = new Set([
  'overview',
  'rankDelta',
  'scoreDelta',
  'winRate',
  'darkHorses',
  'leaderboard',
  'departments',
  'feedback',
  'matches',
  'rank',
  'score',
  'participantCount',
  'totalScoreSum',
  'avgScorePerParticipant',
  'departmentWinRate',
  'avgSubmissionPerParticipant',
  'aiQuestionBonusSum',
  'sort',
  'click',
  'nav',
  'tab',
  'table',
  'metric',
  'github',
  'wechat_qr',
  'author_qr',
  'participant',
  'darkHorse',
  'department',
  'native',
  'download',
  'link',
  'fresh',
  'same_day',
  'older',
  'small',
  'medium',
  'large',
  'http',
  'parse',
  'schema',
  'privacy',
  'missing_file',
  'unknown',
]);

const SNAPSHOT_PATTERN = /^\d{8}T\d{6}\+0800$/;

export function sanitizeAnalyticsProps(input: Record<string, unknown>): AnalyticsProps {
  const output: AnalyticsProps = {};

  for (const [key, value] of Object.entries(input)) {
    if (!ALLOWED_KEYS.has(key)) {
      continue;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
      output[key] = value;
      continue;
    }
    if (typeof value !== 'string') {
      continue;
    }
    if (key === 'snapshotId' && SNAPSHOT_PATTERN.test(value)) {
      output[key] = value;
      continue;
    }
    if (ALLOWED_STRING_VALUES.has(value)) {
      output[key] = value;
    }
  }

  return output;
}

export function createAnalytics({ enabled, sink }: AnalyticsOptions) {
  return {
    track(event: string, props: Record<string, unknown> = {}) {
      if (!enabled || !EVENT_NAME_SET.has(event)) {
        return;
      }
      sink?.(event as AnalyticsEventName, sanitizeAnalyticsProps(props));
    },
  };
}

export const analytics = createAnalytics({
  enabled: false,
});
