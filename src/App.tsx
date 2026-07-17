import type { CSSProperties, ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Copy,
  ExternalLink,
  FileText,
  Flag,
  Info,
  LineChart,
  ListFilter,
  Medal,
  MessageSquareText,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { analytics } from './analytics/analytics';
import { loadDashboardData } from './data/client';
import { ShareCardDialog } from './share/ShareCardDialog';
import {
  createDarkHorseShareRequest,
  createDepartmentShareRequest,
  createEventShareRequest,
  createParticipantShareRequest,
  createShareCardModel,
  type ShareCardRequest,
} from './share/shareCardModel';
import {
  type DashboardPayload,
  type DarkHorseMode,
  type DepartmentAccent,
  type DepartmentColorKey,
  type DepartmentLevelKey,
  type DepartmentMetricKey,
  type SitePageKey,
  type PublicDepartmentMetric,
  type PublicDepartmentParticipant,
  type PublicBestAiEntry,
  type PublicOpenMatch,
  type PublicRankingRow,
  countryFlagsForMatch,
  departmentAccentMapForPayload,
  departmentColorKey,
  departmentParentLabel,
  departmentShortLabel,
  formatPercent,
  formatSignedInteger,
  departmentMetricValue,
  movementTone,
  rowsForDarkHorseMode,
  siteFeedbackCopy,
  siteFooterCopy,
  siteMastheadCopy,
  siteNavigationSections,
  sortedDepartmentsForMetric,
  topTiedRowsByMetric,
} from './lib/dashboardView';

type PageKey = SitePageKey;
type BriefingMode = 'rankDelta' | 'scoreDelta' | 'departments';

const navIconByKey: Record<PageKey, ReactNode> = {
  overview: <Activity size={17} />,
  leaderboard: <Trophy size={17} />,
  darkHorses: <Sparkles size={17} />,
  departments: <UsersRound size={17} />,
  matches: <CalendarClock size={17} />,
  awards: <BookOpen size={17} />,
  feedback: <MessageSquareText size={17} />,
};

const navSections: Array<{
  title: string;
  items: Array<{ key: PageKey; label: string; shortLabel: string; icon: ReactNode }>;
}> = siteNavigationSections().map((section) => ({
  title: section.title,
  items: section.items.map((item) => ({ ...item, icon: navIconByKey[item.key] })),
}));

const navItems = navSections.flatMap((section) => section.items);

const pageLabels = Object.fromEntries(navItems.map((item) => [item.key, item.label])) as Record<PageKey, string>;

const departmentMetricOptions = [
  { key: 'avgScorePerParticipant', label: '参赛者人均分' },
  { key: 'totalScoreSum', label: '总贡献分' },
  { key: 'participantCount', label: '参赛人数' },
  { key: 'aiQuestionBonusSum', label: 'AI 加分贡献' },
] satisfies Array<{ key: DepartmentMetricKey; label: string }>;

const briefingLabels: Record<BriefingMode, string> = {
  rankDelta: '排名变化',
  scoreDelta: '分数变化',
  departments: '部门摘要',
};

const footerCopy = siteFooterCopy();
const feedbackCopy = siteFeedbackCopy();
const REPOSITORY_URL = 'https://github.com/Bono12138/worldcup-rank-room';
const PROJECT_ISSUES_URL = footerCopy.issueUrl;
const PROJECT_DATA_URL = `${REPOSITORY_URL}/tree/main/public/data`;
export const EVENT_SHARE_LABEL = '分享赛事全景';

type IdentityRow = {
  displayName: string;
  departmentLabel?: string;
};

const DepartmentAccentContext = createContext<Record<string, DepartmentAccent>>({});

async function writeClipboardText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the selection-based fallback for browsers that block Clipboard API.
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

function App() {
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState<PageKey>('overview');
  const [briefingMode, setBriefingMode] = useState<BriefingMode>('rankDelta');
  const [darkHorseMode, setDarkHorseMode] = useState<DarkHorseMode>('rank');
  const [departmentLevelKey, setDepartmentLevelKey] =
    useState<DepartmentLevelKey>('team');
  const [departmentMetric, setDepartmentMetric] =
    useState<DepartmentMetricKey>('avgScorePerParticipant');
  const [shareRequest, setShareRequest] = useState<ShareCardRequest | null>(null);

  useEffect(() => {
    let isMounted = true;
    loadDashboardData()
      .then((data) => {
        if (!isMounted) {
          return;
        }
        setPayload(data);
        analytics.track('data_snapshot_seen', {
          snapshotId: data.snapshotId,
          leaderboardBucket: bucketCount(data.hero.leaderboardCount),
          departmentBucket: bucketCount(data.hero.departmentCount),
          openMatchBucket: bucketCount(data.hero.openMatchCount),
        });
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLoadError(error instanceof Error ? error.message : '无法读取数据');
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    analytics.track('page_view', { page });
    window.scrollTo(0, 0);
  }, [page]);

  const darkHorseRows = useMemo(
    () => (payload ? rowsForDarkHorseMode(payload, darkHorseMode) : []),
    [darkHorseMode, payload],
  );
  const selectedDepartmentLevel = useMemo(() => {
    if (!payload) {
      return null;
    }
    return (
      payload.departmentLevels.find((level) => level.key === departmentLevelKey) ??
      payload.departmentLevels[0] ??
      null
    );
  }, [departmentLevelKey, payload]);
  const departmentRows = useMemo(
    () =>
      selectedDepartmentLevel
        ? sortedDepartmentsForMetric(selectedDepartmentLevel.rows, departmentMetric)
        : [],
    [departmentMetric, selectedDepartmentLevel],
  );
  const departmentAccents = useMemo(
    () => (payload ? departmentAccentMapForPayload(payload) : {}),
    [payload],
  );
  const shareModel = useMemo(() => {
    if (!shareRequest) {
      return null;
    }
    const shareOrigin =
      typeof window === 'undefined' ? 'https://example.test/' : window.location.origin;
    return createShareCardModel(shareRequest, shareOrigin);
  }, [shareRequest]);

  if (loadError) {
    return (
      <SystemState
        icon={<CircleAlert size={30} />}
        title="公开数据读取失败"
        detail={`请先运行 npm run generate:data。错误：${loadError}`}
      />
    );
  }

  if (!payload) {
    return (
      <SystemState
        icon={<LineChart size={30} />}
        title="正在读取榜单快照"
        detail="读取本地脱敏公开数据"
      />
    );
  }

  const currentPageLabel = pageLabels[page];

  function changePage(nextPage: PageKey) {
    analytics.track('nav_click', {
      from: page,
      to: nextPage,
      page: nextPage,
      component: 'nav',
    });
    setPage(nextPage);
  }

  function openShareCard(request: ShareCardRequest) {
    analytics.track('share_card_open', { page, cardKind: request.kind });
    setShareRequest(request);
  }

  return (
    <DepartmentAccentContext.Provider value={departmentAccents}>
      <div className="app-shell">
        <Sidebar page={page} payload={payload} onNavigate={changePage} />
        <main className="workspace">
          <TopChrome pageLabel={currentPageLabel} payload={payload} />
          <SiteMasthead
            payload={payload}
            onNavigate={changePage}
            onShareEvent={() => openShareCard(createEventShareRequest(payload))}
          />
          <MobileNav page={page} onNavigate={changePage} />

          {page === 'overview' && (
            <OverviewScreen
              briefingMode={briefingMode}
              departmentMetric={departmentMetric}
              payload={payload}
              onNavigate={changePage}
              onShareEvent={() => openShareCard(createEventShareRequest(payload))}
              onBriefingModeChange={(next) => {
                analytics.track('tab_change', { page: 'overview', tab: next, component: 'tab' });
                setBriefingMode(next);
              }}
            />
          )}
          {page === 'leaderboard' && (
            <LeaderboardScreen
              onShare={(row) => openShareCard(createParticipantShareRequest(row, payload))}
              payload={payload}
            />
          )}
          {page === 'darkHorses' && (
            <DarkHorsesScreen
              baselineMode={payload.baselineMode}
              mode={darkHorseMode}
              rows={darkHorseRows}
              onShare={(row) =>
                openShareCard(createDarkHorseShareRequest(row, darkHorseMode, payload))
              }
              onModeChange={(next) => {
                analytics.track('tab_change', { page: 'darkHorses', tab: next, component: 'tab' });
                setDarkHorseMode(next);
              }}
            />
          )}
          {page === 'departments' && (
            <DepartmentsScreen
              level={selectedDepartmentLevel}
              levels={payload.departmentLevels}
              metric={departmentMetric}
              rows={departmentRows}
              payload={payload}
              onShare={(row, rank) =>
                openShareCard(createDepartmentShareRequest(row, rank, departmentMetric, payload))
              }
              onLevelChange={(next) => {
                analytics.track('metric_switch', {
                  page: 'departments',
                  metric: next,
                  component: 'department_level',
                });
                setDepartmentLevelKey(next);
              }}
              onMetricChange={(next) => {
                analytics.track('metric_switch', {
                  page: 'departments',
                  metric: next,
                  component: 'metric',
                });
                setDepartmentMetric(next);
              }}
            />
          )}
          {page === 'matches' && <MatchesScreen payload={payload} />}
          {page === 'awards' && <AwardsScreen payload={payload} />}
          {page === 'feedback' && <FeedbackScreen payload={payload} />}
          <SiteFooter />
        </main>
      </div>
      <ShareCardDialog
        model={shareModel}
        onClose={() => setShareRequest(null)}
        onTrack={(event, method) => {
          if (!shareModel) {
            return;
          }
          analytics.track(event, {
            page,
            cardKind: shareModel.kind,
            shareMethod: method,
          });
        }}
      />
    </DepartmentAccentContext.Provider>
  );
}

function Sidebar({
  page,
  payload,
  onNavigate,
}: {
  page: PageKey;
  payload: DashboardPayload;
  onNavigate: (page: PageKey) => void;
}) {
  return (
    <aside className="sidebar" aria-label="主导航">
      <div className="brand">
        <div className="brand-mark">
          <LineChart size={20} />
        </div>
        <div>
          <strong>{payload.copy.title}</strong>
          <span>赛事只读演示站</span>
        </div>
      </div>

      <nav className="nav-list">
        {navSections.map((section) => (
          <div className="nav-section" key={section.title}>
            <span className="nav-section-title">{section.title}</span>
            {section.items.map((item) => (
              <button
                className={page === item.key ? 'nav-item is-active' : 'nav-item'}
                key={item.key}
                onClick={() => onNavigate(item.key)}
                type="button"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-status">
        <div>
          <span>更新</span>
          <strong>{payload.updatedAtLabel}</strong>
        </div>
      </div>
    </aside>
  );
}

function MobileNav({
  page,
  onNavigate,
}: {
  page: PageKey;
  onNavigate: (page: PageKey) => void;
}) {
  return (
    <nav className="mobile-nav" aria-label="移动端导航">
      {navItems.map((item) => (
        <button
          className={page === item.key ? 'is-active' : ''}
          key={item.key}
          onClick={() => onNavigate(item.key)}
          type="button"
        >
          {item.icon}
          <span>{item.shortLabel}</span>
        </button>
      ))}
    </nav>
  );
}

function TopChrome({
  pageLabel,
  payload,
}: {
  pageLabel: string;
  payload: DashboardPayload;
}) {
  return (
    <header className="top-chrome">
      <div>
        <span className="app-caption">World Cup Rank Room</span>
        <h1>{pageLabel}</h1>
      </div>
      <div className="top-chips" aria-label="数据状态">
        <StatusChip label="更新" value={payload.updatedAtLabel} />
        <StatusChip label="快照" value={compactSnapshotLabel(payload.snapshotId)} />
        <StatusChip label="基线" value={compactSnapshotLabel(payload.baselineSnapshotId)} />
        <StatusChip
          label="状态"
          value={visibilityLabel(payload.visibility)}
          icon={<ShieldCheck size={14} />}
        />
      </div>
    </header>
  );
}

function SiteMasthead({
  payload,
  onNavigate,
  onShareEvent,
}: {
  payload: DashboardPayload;
  onNavigate: (page: PageKey) => void;
  onShareEvent: () => void;
}) {
  const copy = siteMastheadCopy(payload);
  return (
    <section className="site-masthead" aria-label="网站说明">
      <div className="site-masthead-brand">
        <span aria-hidden="true" className="site-masthead-mark">⚽</span>
        <div>
          <strong>{copy.title}</strong>
          <span>{copy.description}</span>
        </div>
      </div>
      <div className="site-masthead-actions">
        <button className="site-masthead-share" onClick={onShareEvent} type="button">
          <Share2 size={14} />
          {EVENT_SHARE_LABEL}
        </button>
        <button onClick={() => onNavigate('matches')} type="button">
          <CalendarClock size={14} />
          {copy.primaryAction}
        </button>
        <button onClick={() => onNavigate('leaderboard')} type="button">
          <Trophy size={14} />
          {copy.secondaryAction}
        </button>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>{footerCopy.text}</span>
      <div className="site-footer-actions">
        <a href={footerCopy.profileUrl} rel="noreferrer" target="_blank">
          <ExternalLink size={13} />
          @Bono12138
        </a>
        <a href={PROJECT_ISSUES_URL} rel="noreferrer" target="_blank">
          <MessageSquareText size={13} />
          联系作者
        </a>
      </div>
    </footer>
  );
}

function OverviewScreen({
  payload,
  briefingMode,
  departmentMetric,
  onNavigate,
  onShareEvent,
  onBriefingModeChange,
}: {
  payload: DashboardPayload;
  briefingMode: BriefingMode;
  departmentMetric: DepartmentMetricKey;
  onNavigate: (page: PageKey) => void;
  onShareEvent: () => void;
  onBriefingModeChange: (mode: BriefingMode) => void;
}) {
  const rankRows = payload.darkHorsesByRank.slice(0, 8);
  const scoreRows = payload.darkHorsesByScore.slice(0, 8);
  const departmentRows = sortedDepartmentsForMetric(payload.departmentMetrics, departmentMetric).slice(0, 6);
  const departmentFocusRows = sortedDepartmentsForMetric(payload.departmentMetrics, 'participantCount').slice(0, 3);
  const rankMoverTies = topTiedRowsByMetric(payload.darkHorsesByRank, 'rankDelta');
  const primaryRows = briefingMode === 'rankDelta' ? rankRows : scoreRows;
  const displayedBriefingCount = briefingMode === 'departments' ? departmentRows.length : primaryRows.length;
  const totalBriefingCount =
    briefingMode === 'departments'
      ? payload.departmentMetrics.length
      : briefingMode === 'rankDelta'
        ? payload.darkHorsesByRank.length
        : payload.darkHorsesByScore.length;

  return (
    <div className="overview-layout">
      <section className="main-column">
        <HeroBanner payload={payload} onNavigate={onNavigate} onShareEvent={onShareEvent} />
        <MetricStrip payload={payload} rankMoverTies={rankMoverTies} onNavigate={onNavigate} />
        <div className="overview-focus-grid">
          <TopThreeStrip rows={payload.topThree} />
          <DepartmentFocusStrip rows={departmentFocusRows} onNavigate={onNavigate} />
        </div>
        <ActivitySummary payload={payload} />

        <section className="surface briefing-surface">
          <div className="section-head">
            <PanelTitle icon={<ListFilter size={18} />} title="排名变化摘要" />
            <SegmentedControl
              items={(Object.keys(briefingLabels) as BriefingMode[]).map((key) => ({
                key,
                label: briefingLabels[key],
              }))}
              onChange={(next) => onBriefingModeChange(next as BriefingMode)}
              value={briefingMode}
            />
          </div>

          {briefingMode === 'departments' ? (
            <DepartmentBars metric={departmentMetric} rows={departmentRows} compact />
          ) : (
            <BriefingTable rows={primaryRows} mode={briefingMode} />
          )}
          <SectionFooter
            count={displayedBriefingCount}
            total={totalBriefingCount}
            label={briefingMode === 'departments' ? '部门' : '记录'}
            onClick={() =>
              onNavigate(
                briefingMode === 'departments'
                  ? 'departments'
                  : 'darkHorses',
              )
            }
          />
        </section>

      </section>

      <IntelligenceRail payload={payload} onNavigate={onNavigate} />
    </div>
  );
}

function HeroBanner({
  payload,
  onNavigate,
  onShareEvent,
}: {
  payload: DashboardPayload;
  onNavigate: (page: PageKey) => void;
  onShareEvent: () => void;
}) {
  const nextMatches = payload.openMatches.slice(0, 4);
  return (
    <section className="hero-banner">
      <div aria-hidden="true" className="hero-mascot-art demo-football-mark">⚽</div>
      <div className="hero-copy">
        <span className="hero-eyebrow">OPEN-SOURCE DEMO</span>
        <h2>赛事预测榜单参考实现</h2>
        <p>
          展示榜单、赛程、AI 加分和团队对比的完整前端信息架构。当前所有姓名、团队和赛程均为虚构演示数据。
        </p>
        <div className="hero-actions">
          <button className="hero-share-action" onClick={onShareEvent} type="button">
            <Share2 size={15} />
            {EVENT_SHARE_LABEL}
          </button>
          <button onClick={() => onNavigate('matches')} type="button">
            查看示例赛程
            <ArrowRight size={15} />
          </button>
          <button onClick={() => onNavigate('leaderboard')} type="button">
            查看总积分榜
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
      <div className="hero-visual" aria-label="示例赛事赛程预览">
        <div className="flag-cloud">
          {nextMatches.length ? (
            nextMatches.map((match) => (
              <div className="flag-match-card" key={match.matchLabel}>
                <FlagPair matchLabel={match.matchLabel} />
                <strong>{compactMatchLabel(match.matchLabel)}</strong>
                <small>{match.deadlineLabel || match.kickoffLabel || '时间待确认'}</small>
              </div>
            ))
          ) : (
            <div className="flag-match-card">
              <span className="flag-pair" aria-hidden="true">
                <span className="flag-token is-empty">
                  <Flag size={15} />
                </span>
              </span>
              <strong>暂无开放比赛</strong>
              <small>等待示例数据更新</small>
            </div>
          )}
        </div>
        <div className="match-ticket">
          <Flag size={18} />
          <strong>{payload.openMatches.length} 场开放比赛</strong>
          <span>按截止日期分组，适合作为赛事预测入口参考</span>
        </div>
      </div>
    </section>
  );
}

function MetricStrip({
  payload,
  rankMoverTies,
  onNavigate,
}: {
  payload: DashboardPayload;
  rankMoverTies: PublicRankingRow[];
  onNavigate: (page: PageKey) => void;
}) {
  const leader = payload.topThree[0];
  const rankComparisonDetail = baselineComparisonDetail(payload.baselineMode);
  const rankMoverDetail =
    rankMoverTies.length > 1 ? `${rankMoverTies.length} 人并列 · ${rankComparisonDetail}` : rankComparisonDetail;
  return (
    <section className="metric-strip" aria-label="概览指标">
      <MetricCell
        label="当前榜首"
        value={leader?.displayName ?? '-'}
        detail={leader ? `#${leader.rank} · ${formatScore(leader.totalScore)} 分` : '暂无榜单'}
        identityStyle="badge"
        rows={leader ? [leader] : []}
        onClick={() => onNavigate('leaderboard')}
      />
      <MetricCell
        label="在榜参赛者"
        value={`${payload.hero.leaderboardCount}`}
        detail="已进入演示榜单"
        onClick={() => onNavigate('leaderboard')}
      />
      <MetricCell
        label="最大跃升"
        tone={movementTone(payload.hero.biggestRankDelta)}
        value={formatSignedInteger(payload.hero.biggestRankDelta)}
        detail={rankMoverTies.length ? rankMoverDetail : '暂无变化'}
        rows={rankMoverTies}
        onClick={() => onNavigate('darkHorses')}
      />
      <MetricCell
        label="开放比赛"
        value={`${payload.hero.openMatchCount}`}
        detail="可查看示例赛程"
        onClick={() => onNavigate('matches')}
      />
    </section>
  );
}

function TopThreeStrip({ rows }: { rows: PublicRankingRow[] }) {
  return (
    <section className="surface top-strip">
      <PanelTitle icon={<Medal size={18} />} title="当前前三名" />
      <div className="top-three-list">
        {rows.map((row, index) => (
          <div className="top-three-item" key={row.displayName}>
            <span className="top-rank-badge">{index + 1}</span>
            <div className="top-three-copy">
              <ParticipantIdentity row={row} />
              <div className="top-three-stats">
                <strong>{formatScore(row.totalScore)} 分</strong>
                <span>
                  预测 {formatScore(row.predictionScore)} · AI +{formatScore(row.aiQuestionBonus)} · 命中{' '}
                  {row.correctCount}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DepartmentFocusStrip({
  rows,
  onNavigate,
}: {
  rows: PublicDepartmentMetric[];
  onNavigate: (page: PageKey) => void;
}) {
  const departmentAccents = useContext(DepartmentAccentContext);

  return (
    <section className="surface department-focus-strip">
      <div className="section-head">
        <PanelTitle icon={<UsersRound size={18} />} title="部门战队焦点" />
        <button className="text-link-button" onClick={() => onNavigate('departments')} type="button">
          查看全部
          <ArrowRight size={14} />
        </button>
      </div>
      <p className="focus-note">按当前演示榜单在榜人数排序，适合替换为你自己的聚合数据口径。</p>
      <div className="department-focus-list">
        {rows.map((row, index) => (
          <button
            className="department-focus-card"
            key={row.departmentLabel}
            onClick={() => onNavigate('departments')}
            style={departmentTheme(row.departmentLabel, departmentAccents[row.departmentLabel])}
            type="button"
          >
            <span className="top-rank-badge">{index + 1}</span>
            <span className="department-focus-copy">
              <strong>{departmentShortLabel(row.departmentLabel)}</strong>
              <small>{departmentParentLabel(row.departmentLabel) || '部门归属'}</small>
            </span>
            <span className="department-focus-stats">
              <strong>{row.participantCount} 人</strong>
              <small>人均 {formatScore(row.avgScorePerParticipant)} 分 · 总分 {formatScore(row.totalScoreSum)}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function ActivitySummary({ payload }: { payload: DashboardPayload }) {
  const rules = payload.copy.scoringRules ?? payload.methodology.scoringRules ?? [];
  const ruleCards = [
    { label: '1', title: '用 AI 做赛前分析', text: '用 Cursor、ChatGPT 等工具完成分析，并导出 Markdown 文档。' },
    { label: '2', title: '连接你的预测入口', text: '本参考项目不包含提交后端；可按团队权限接入你自己的表单或服务。' },
    { label: '3', title: '看榜单和优秀案例', text: '积分、AI 提问、排名变化和团队参与会在这里汇总展示。' },
  ];
  return (
    <section className="surface activity-summary">
      <div className="activity-intro">
        <PanelTitle icon={<ClipboardList size={18} />} title="活动规则" />
        <p>{payload.copy.activityIntro ?? payload.methodology.activityIntro}</p>
      </div>
      <div className="play-steps">
        {ruleCards.map((rule) => (
          <div className="play-step" key={rule.label}>
            <span>{rule.label}</span>
            <strong>{rule.title}</strong>
            <p>{rule.text}</p>
          </div>
        ))}
      </div>
      <div className="rule-grid">
        {rules.map((rule) => (
          <div className="rule-item" key={rule}>
            <CheckCircle2 size={15} />
            <span>{rule}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function IntelligenceRail({
  payload,
  onNavigate,
}: {
  payload: DashboardPayload;
  onNavigate: (page: PageKey) => void;
}) {
  const rankMovers = spotlightRows(payload.darkHorsesByRank, 'rankDelta');
  const scoreMovers = spotlightRows(payload.darkHorsesByScore, 'scoreDelta');

  return (
    <aside className="rail" aria-label="情报栏">
      <RailModule icon={<Sparkles size={17} />} title="排名变化亮点">
        <p className="module-note">优先展示当前并列第一；没有并列时展示前三。</p>
        <div className="rail-scroll-window">
          <RailMoverGroup label="排名跃升" rows={rankMovers} metric="rankDelta" />
          <RailMoverGroup label="分数增长" rows={scoreMovers} metric="scoreDelta" />
        </div>
        <InlineAction onClick={() => onNavigate('darkHorses')}>查看完整黑马变化榜</InlineAction>
      </RailModule>

      <RailModule icon={<CalendarClock size={17} />} title="开放比赛">
        <OpenMatchList matches={payload.openMatches.slice(0, 3)} />
        <SectionFooter
          count={Math.min(payload.openMatches.length, 3)}
          total={payload.openMatches.length}
          label="场比赛"
          onClick={() => onNavigate('matches')}
        />
      </RailModule>

      <RailModule icon={<ShieldCheck size={17} />} title="数据口径" compact>
        <MethodNote payload={payload} compact minimal />
      </RailModule>
    </aside>
  );
}

function spotlightRows(
  rows: PublicRankingRow[],
  metric: 'rankDelta' | 'scoreDelta',
): PublicRankingRow[] {
  const tied = topTiedRowsByMetric(rows, metric);
  return tied.length > 1 ? tied : rows.slice(0, 3);
}

function RailMoverGroup({
  label,
  rows,
  metric,
}: {
  label: string;
  rows: PublicRankingRow[];
  metric: 'rankDelta' | 'scoreDelta';
}) {
  return (
    <section className="rail-mover-group">
      <div className="rail-group-label">
        <span>{label}</span>
        {rows.length > 1 && <em>{rows.length} 人</em>}
      </div>
      <div className="rail-mover-list">
        {rows.length ? (
          rows.map((row) => (
            <SignalRow
              key={`${label}-${row.displayName}`}
              label=""
              row={row}
              value={metric === 'rankDelta' ? formatSignedInteger(row.rankDelta) : formatSignedNumber(row.scoreDelta)}
            />
          ))
        ) : (
          <p className="muted">暂无变化。</p>
        )}
      </div>
    </section>
  );
}

function LeaderboardScreen({
  payload,
  onShare,
}: {
  payload: DashboardPayload;
  onShare: (row: PublicRankingRow) => void;
}) {
  return (
    <div className="page-grid leaderboard-page">
      <section className="surface">
        <div className="section-head">
          <PanelTitle icon={<Trophy size={18} />} title="总榜" />
          <span className="section-note">{payload.leaderboard.length} 人在榜</span>
        </div>
        <RankingTable emphasis="rank" onShare={onShare} rows={payload.leaderboard} />
      </section>
      <div className="leaderboard-help-grid">
        <section className="surface">
          <PanelTitle icon={<FileText size={18} />} title="榜单字段说明" />
          <InfoCallout>
            个人榜单只有一套排名：按当前总积分排序。命中/提交只作为参考，因为提交数可能包含尚未结算的预测，不能直接当作真实准确率。
          </InfoCallout>
          <DefinitionList
            items={definitionsFor(payload, [
              '总积分',
              '预测积分',
              '最佳 AI 提问加分',
              '命中/提交参考',
              '正确场次',
              '累计提交数',
              '排名变化',
              '分数变化',
            ])}
          />
        </section>
        <section className="surface">
          <PanelTitle icon={<ListFilter size={18} />} title="看榜提示" />
          <InfoCallout>
            看“谁领先”以当前排名和总积分为准；看“命中表现”看同一行里的命中/提交参考；看“谁变化最大”请切到黑马变化榜。
          </InfoCallout>
        </section>
      </div>
    </div>
  );
}

function DarkHorsesScreen({
  baselineMode,
  mode,
  rows,
  onShare,
  onModeChange,
}: {
  baselineMode: DashboardPayload['baselineMode'];
  mode: DarkHorseMode;
  rows: PublicRankingRow[];
  onShare: (row: PublicRankingRow) => void;
  onModeChange: (mode: DarkHorseMode) => void;
}) {
  const baselineText = baselineFormulaPrefix(baselineMode);
  return (
    <section className="surface">
      <div className="section-head">
        <PanelTitle icon={<Sparkles size={18} />} title="黑马变化榜" />
        <SegmentedControl
          items={[
            { key: 'rank', label: '按排名跃升' },
            { key: 'score', label: '按分数增长' },
          ]}
          onChange={(next) => onModeChange(next as DarkHorseMode)}
          value={mode}
        />
      </div>
      <InfoCallout>
        {mode === 'rank'
          ? `排名跃升 = ${baselineText}排名 - 当前排名；只纳入正向跃升。并列时优先看分数增长，再看当前排名。`
          : `分数增长 = 当前总积分 - ${baselineText}总积分；只纳入正向增长。并列时优先看排名跃升，再看当前排名。`}
      </InfoCallout>
      <RankingTable
        emphasis={mode === 'rank' ? 'rankDelta' : 'scoreDelta'}
        onShare={onShare}
        rows={rows}
      />
    </section>
  );
}

function DepartmentsScreen({
  level,
  levels,
  metric,
  rows,
  payload,
  onShare,
  onLevelChange,
  onMetricChange,
}: {
  level: DashboardPayload['departmentLevels'][number] | null;
  levels: DashboardPayload['departmentLevels'];
  metric: DepartmentMetricKey;
  rows: PublicDepartmentMetric[];
  payload: DashboardPayload;
  onShare: (row: PublicDepartmentMetric, rank: number) => void;
  onLevelChange: (level: DepartmentLevelKey) => void;
  onMetricChange: (metric: DepartmentMetricKey) => void;
}) {
  const [selectedDepartmentLabel, setSelectedDepartmentLabel] = useState('');
  const selectedDepartment = useMemo(() => {
    if (!rows.length) {
      return null;
    }
    return (
      rows.find((row) => row.departmentLabel === selectedDepartmentLabel) ??
      rows[0]
    );
  }, [rows, selectedDepartmentLabel]);

  useEffect(() => {
    if (!rows.length) {
      setSelectedDepartmentLabel('');
      return;
    }
    if (!rows.some((row) => row.departmentLabel === selectedDepartmentLabel)) {
      setSelectedDepartmentLabel(rows[0].departmentLabel);
    }
  }, [rows, selectedDepartmentLabel]);

  return (
    <div className="page-grid departments-page">
      <section className="surface">
        <div className="section-head department-toolbar">
          <PanelTitle icon={<UsersRound size={18} />} title="部门战队榜" />
          <div className="stacked-controls">
            <SegmentedControl
              items={levels.map((item) => ({
                key: item.key,
                label: item.label,
              }))}
              onChange={(next) => onLevelChange(next as DepartmentLevelKey)}
              value={level?.key ?? 'team'}
            />
            <SegmentedControl
              items={departmentMetricOptions}
              onChange={(next) => onMetricChange(next as DepartmentMetricKey)}
              value={metric}
            />
          </div>
        </div>
        {level && (
          <InfoCallout>
            当前粒度：{level.description} 花名册总人数暂不作为分母，因此本页只统计当前榜单里的在榜参赛者。点击任意部门可查看该部门参赛者明细。
          </InfoCallout>
        )}
        <DepartmentMetricExplainer metric={metric} />
        <DepartmentBars
          metric={metric}
          onSelect={(row) => {
            analytics.track('department_select', {
              page: 'departments',
              metric,
              participantBucket: bucketCount(row.participantCount),
            });
            setSelectedDepartmentLabel(row.departmentLabel);
          }}
          rows={rows}
          selectedLabel={selectedDepartment?.departmentLabel}
        />
      </section>
      <section className="surface">
        <PanelTitle icon={<UsersRound size={18} />} title="选中部门参赛者" />
        <SelectedDepartmentPanel
          department={selectedDepartment}
          onShare={
            selectedDepartment
              ? () => {
                  const rank = rows.findIndex(
                    (row) => row.departmentLabel === selectedDepartment.departmentLabel,
                  ) + 1;
                  if (rank > 0) {
                    onShare(selectedDepartment, rank);
                  }
                }
              : undefined
          }
        />
      </section>
      <section className="surface">
        <PanelTitle icon={<ShieldCheck size={18} />} title="部门计算说明" />
        <MethodNote payload={payload} />
        <DefinitionList
          items={definitionsFor(payload, [
            '参赛者人均分',
            '总贡献分',
            '参赛人数',
            'AI 加分贡献',
            '团队命中/提交参考',
          ])}
        />
      </section>
    </div>
  );
}

function MatchesScreen({ payload }: { payload: DashboardPayload }) {
  return (
    <div className="page-grid two-column">
      <section className="surface">
        <div className="section-head">
          <PanelTitle icon={<CalendarClock size={18} />} title="开放比赛" />
          <a className="external-link" href={PROJECT_DATA_URL} rel="noreferrer" target="_blank">
            <ExternalLink size={15} />
            查看示例数据
          </a>
        </div>
        <InfoCallout>
          这是只读的前端参考实现。比赛按截止日期分组；需要提交功能时，请接入自有表单或服务端，而不是把账号或内部接口放进浏览器。
        </InfoCallout>
        <OpenMatchList matches={payload.openMatches} expanded />
      </section>
      <section className="surface">
        <PanelTitle icon={<ShieldCheck size={18} />} title="公开口径" />
        <MethodNote payload={payload} />
        <div className="method-list">
          {payload.methodology.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      </section>
    </div>
  );
}

function AwardsScreen({ payload }: { payload: DashboardPayload }) {
  const entries = payload.awards.bestAiEntries ?? [];
  return (
    <div className="page-grid awards-page">
      <section className="surface">
        <div className="section-head">
          <PanelTitle icon={<BookOpen size={18} />} title="最佳 AI 提问" />
          <span className="section-note">{entries.length} 篇入选</span>
        </div>
        <p className="helper-text">
          管理员评选出的优秀 AI 分析案例。活动进行中仅展示入选名单，Markdown 文档将在活动结束后开放查看与下载。
          最佳提问从文档质量评审，即使当场预测结果失败也可能入选。
        </p>
        <BestAiEntryList entries={entries} />
      </section>
      <section className="surface awards-side">
        <PanelTitle icon={<ShieldCheck size={18} />} title="AI 提问加分说明" />
        <InfoCallout>
          “最佳 AI 提问”看的是提交文档的分析质量，不等于那场比赛一定预测正确。入选后会进入 AI 加分字段，再计入总积分。
        </InfoCallout>
        <DefinitionList items={definitionsFor(payload, ['最佳 AI 提问加分', '总积分'])} />
        <div className="side-divider" />
        <div>
          <div className="section-head">
            <PanelTitle icon={<Trophy size={18} />} title="AI 加分榜" />
            <span className="section-note">{payload.awards.aiQuestionBonusLeaders.length} 人获得加分</span>
          </div>
          <CompactAwardList rows={payload.awards.aiQuestionBonusLeaders} />
        </div>
      </section>
    </div>
  );
}

function FeedbackScreen({ payload }: { payload: DashboardPayload }) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'blocked'>('idle');
  const [showWechatQr, setShowWechatQr] = useState(false);
  const feedback = payload.methodology.feedback;
  const author = payload.methodology.author;
  const template = [
    `问题类型：${feedbackCopy.reportTypes.join(' / ')}`,
    '页面位置：',
    '看到的问题：',
    '期望结果：',
    '截图：',
    `发生时间：${new Date().toLocaleString('zh-CN', { hour12: false })}`,
  ].join('\n');

  async function copyTemplate() {
    const didCopy = await writeClipboardText(template);
    setCopyStatus(didCopy ? 'copied' : 'blocked');
    window.setTimeout(() => setCopyStatus('idle'), 2200);
  }

  function openWechatQr() {
    analytics.track('wechat_qr_open', {
      page: 'feedback',
      component: 'author_qr',
      channel: 'wechat_qr',
    });
    setShowWechatQr(true);
  }

  return (
    <div className="page-grid feedback-page">
      <section className="surface feedback-report-panel">
        <div className="section-head">
          <PanelTitle icon={<MessageSquareText size={18} />} title={feedbackCopy.reportTitle} />
          <a className="external-link is-secondary" href={feedbackCopy.issueUrl} rel="noreferrer" target="_blank">
            <ExternalLink size={15} />
            GitHub Issues
          </a>
        </div>
        <p className="helper-text">
          这是一个公开学习版。欢迎提交数据、展示、可访问性或功能建议；请勿把个人资料、内部链接、密钥或截图中的敏感信息带入 Issue。
        </p>

        <div className="feedback-flow">
          <div className="feedback-step">
            <span>1</span>
            <strong>先选问题类型</strong>
            <p>{feedbackCopy.reportTypes.join(' / ')}</p>
          </div>
          <div className="feedback-step">
            <span>2</span>
            <strong>复制上报模板</strong>
            <p>保留页面位置、看到的问题、期望结果和截图，后续能回溯到具体事件。</p>
          </div>
          <div className="feedback-step">
            <span>3</span>
            <strong>在 GitHub Issues 创建反馈</strong>
            <p>{feedbackCopy.afterOpenGuide}</p>
          </div>
        </div>

        <div className="feedback-category-grid">
          <div>
            <strong>数据错误</strong>
            <p>请带上榜单行、分数或比赛名称，以及你认为正确的口径来源。</p>
          </div>
          <div>
            <strong>页面显示</strong>
            <p>请带截图、设备类型和大概窗口宽度，方便复现错位或截断。</p>
          </div>
          <div>
            <strong>功能建议</strong>
            <p>请写清楚使用场景、你想做的动作，以及这个功能会帮谁省时间。</p>
          </div>
          <div>
            <strong>内容补充</strong>
            <p>请说明缺失的使用场景或数据口径；不要提交真实参赛者、部门或内部页面截图。</p>
          </div>
        </div>

        <div className="feedback-template">
          <pre>{template}</pre>
          <div className="feedback-actions">
            <a className="external-link" href={feedbackCopy.issueUrl} rel="noreferrer" target="_blank">
              <ExternalLink size={15} />
              {feedbackCopy.quickActionLabel}
            </a>
            <button className="is-secondary" onClick={copyTemplate} type="button">
              {copyStatus === 'copied' ? <CheckCircle2 size={15} /> : <Copy size={15} />}
              {copyStatus === 'copied'
                ? '已复制'
                : copyStatus === 'blocked'
                  ? '复制受限，请手动复制'
                  : feedbackCopy.copyOnlyLabel}
            </button>
          </div>
        </div>

        <div className="method-list">
          <p>主通道：{feedback?.primaryChannel ?? 'GitHub Issues'}。</p>
          <p>联系人：{feedback?.contactName ?? 'Bono Ackerman'}（{feedback?.contactAlias ?? '@Bono12138'}）。</p>
          <p>提交入口：<a href={feedbackCopy.issueUrl} rel="noreferrer" target="_blank">{feedbackCopy.issueUrl}</a></p>
        </div>
      </section>

      <section className="surface contact-card is-secondary">
        <details className="author-disclosure" open>
          <summary>
            <span>
              <UserRound size={18} />
              关于作者 / Open Source
            </span>
            <ChevronDown size={16} />
          </summary>
          <div className="author-profile">
            <span aria-hidden="true" className="author-monogram">BA</span>
            <div>
              <strong>{author?.name ?? 'Bono Ackerman'} <span>{author?.alias ?? '@Bono12138'}</span></strong>
              <p>{author?.department ?? '独立开发者 · AI 产品与数据体验'}</p>
              <p>{author?.contact ?? 'GitHub @Bono12138 · 扫描二维码添加微信'}</p>
            </div>
          </div>
          <div className="author-bio">
            <p>
              这是一个从活动型数据产品中抽取出来的公开参考实现：保留产品信息架构、隐私边界和分享卡设计，移除真实组织数据与运行配置。
            </p>
            <p>
              Bono Ackerman 关注 AI 应用、数据产品、可视化与端到端工作流；希望把真实业务里的好方法沉淀成可复用、可学习的开源作品。
            </p>
            <p>
              如果你想交流产品设计、数据可视化、AI 工作流或合作机会，欢迎通过 GitHub Issue 或个人微信联系我。
            </p>
          </div>
          <div className="author-actions">
            <a className="external-link" href={footerCopy.profileUrl} rel="noreferrer" target="_blank">
              <ExternalLink size={15} />
              GitHub 主页
            </a>
            <a className="external-link is-secondary" href={REPOSITORY_URL} rel="noreferrer" target="_blank">
              <FileText size={15} />
              项目源码
            </a>
            <button className="external-link is-secondary" onClick={openWechatQr} type="button">
              <QrCode size={15} />
              加个人微信
            </button>
          </div>
          <p className="helper-text">
            个人微信二维码由作者主动授权用于公开联系；它不会进入分享卡、演示数据或行为追踪。
          </p>
        </details>
      </section>
      {showWechatQr && <AuthorWechatQrDialog onClose={() => setShowWechatQr(false)} />}
    </div>
  );
}

function AuthorWechatQrDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div className="share-dialog-backdrop" onMouseDown={onClose} role="presentation">
      <section
        aria-labelledby="author-wechat-qr-title"
        aria-modal="true"
        className="contact-qr-dialog"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="contact-qr-dialog-head">
          <div>
            <span>联系作者</span>
            <h2 id="author-wechat-qr-title">加个人微信</h2>
          </div>
          <button aria-label="关闭个人微信二维码" autoFocus className="share-dialog-close" onClick={onClose} type="button">
            ×
          </button>
        </div>
        <img alt="Bono Ackerman 个人微信二维码" className="wechat-qr-image" src="/assets/bono-wechat-qr.png" />
        <p>请使用微信扫一扫添加；二维码不会出现在分享卡中。</p>
      </section>
    </div>
  );
}

function BriefingTable({ rows, mode }: { rows: PublicRankingRow[]; mode: BriefingMode }) {
  if (!rows.length) {
    return <p className="muted">当前快照没有可比较变化。</p>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table compact-table">
        <thead>
          <tr>
            <th>参赛者</th>
            <th>当前</th>
            <th>此前</th>
            <th>{mode === 'scoreDelta' ? '分数变化' : '排名变化'}</th>
            <th>总分</th>
            <th>提交</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${mode}-${row.displayName}-${row.rank}`}>
              <td>
                <ParticipantIdentity row={row} />
              </td>
              <td>#{row.rank}</td>
              <td>#{row.previousRank}</td>
              <td>
                {mode === 'scoreDelta' ? (
                  <strong className="number-blue">{formatSignedNumber(row.scoreDelta)}</strong>
                ) : (
                  <MovementChip value={row.rankDelta} />
                )}
              </td>
              <td>{formatScore(row.totalScore)}</td>
              <td>{row.submissionCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BestAiEntryList({ entries }: { entries: PublicBestAiEntry[] }) {
  if (!entries.length) {
    return <p className="muted">暂无最佳 AI 提问入选名单。</p>;
  }

  return (
    <div className="best-ai-list">
      {entries.map((entry, index) => (
        <article className="best-ai-card" key={`${entry.displayName}-${entry.matchLabel}-${entry.submittedAtLabel}`}>
          <span className="award-badge">最佳AI提问</span>
          <div className="best-ai-main">
            <span className="best-ai-index">{index + 1}</span>
            <div>
              <ParticipantIdentity row={{ displayName: entry.displayName, departmentLabel: entry.departmentLabel }} />
              <strong className="best-ai-match">{entry.matchLabel}</strong>
              <p>
                预测 {entry.predictionLabel || '未标注'} · 提交于 {entry.submittedAtLabel || '未标注'}
              </p>
            </div>
          </div>
          <em>{entry.availabilityLabel}</em>
        </article>
      ))}
    </div>
  );
}

function CompactAwardList({ rows }: { rows: DashboardPayload['awards']['aiQuestionBonusLeaders'] }) {
  if (!rows.length) {
    return <p className="muted">暂无 AI 提问加分。</p>;
  }
  return (
    <div className="compact-list">
      {rows.map((row) => (
        <div className="compact-row" key={`${row.displayName}-${row.aiQuestionBonus}`}>
          <div>
            <ParticipantIdentity row={row} />
            <span className="compact-row-meta">
              #{row.rank}，总分 {formatScore(row.totalScore)}
            </span>
          </div>
          <strong>+{formatScore(row.aiQuestionBonus)}</strong>
        </div>
      ))}
    </div>
  );
}

function DefinitionList({ items }: { items: Array<{ label: string; formula: string }> }) {
  if (!items.length) {
    return null;
  }
  return (
    <div className="definition-list">
      {items.map((item) => (
        <div className="definition-row" key={item.label}>
          <strong>{item.label}</strong>
          <span>{item.formula}</span>
        </div>
      ))}
    </div>
  );
}

function definitionsFor(
  payload: DashboardPayload,
  labels: string[],
): Array<{ label: string; formula: string }> {
  const definitions = payload.methodology.metricDefinitions ?? fallbackDefinitions();
  return labels
    .map((label) => definitions.find((item) => item.label === label))
    .filter((item): item is { label: string; formula: string } => Boolean(item));
}

function fallbackDefinitions(): Array<{ label: string; formula: string }> {
  return [
    { label: '总积分', formula: '预测积分 + 最佳 AI 提问加分。' },
    { label: '预测积分', formula: '每猜对一场比赛 +5 分。' },
    { label: '最佳 AI 提问加分', formula: '每次入选最佳 AI 提问 +5 分。' },
    { label: '排名变化', formula: '基线快照排名 - 当前排名。' },
    { label: '分数变化', formula: '当前总积分 - 基线快照总积分。' },
    { label: '命中/提交参考', formula: '正确场次 / 累计提交数；累计提交数可能包含未结算预测，不等于真实准确率分母。' },
    { label: '正确场次', formula: '榜单字段，表示已提交预测中命中的场次数。' },
    { label: '累计提交数', formula: '榜单字段，表示参赛者累计提交预测的次数，可能包含尚未结算的预测。' },
    { label: '参赛人数', formula: '当前榜单中归属到该部门的参赛者人数；不使用花名册总人数。' },
    { label: '总贡献分', formula: '部门在榜参赛者总积分合计。' },
    { label: '参赛者人均分', formula: '部门参赛者总积分 / 部门参赛人数。' },
    { label: '团队命中/提交参考', formula: '部门在榜参赛者命中场次合计 / 累计提交数合计；只作辅助参考。' },
    { label: 'AI 加分贡献', formula: '部门在榜参赛者最佳 AI 提问加分合计。' },
  ];
}

function RankingTable({
  rows,
  emphasis,
  onShare,
}: {
  rows: PublicRankingRow[];
  emphasis: 'rank' | 'rankDelta' | 'scoreDelta';
  onShare: (row: PublicRankingRow) => void;
}) {
  if (!rows.length) {
    return <p className="muted">暂无可展示数据。</p>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>当前排名</th>
            <th>参赛者</th>
            <th>预测积分</th>
            <th>AI 加分</th>
            <th>总分</th>
            <th>排名变化</th>
            <th>分数变化</th>
            <th>命中/提交</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.displayName}-${row.rank}`}>
              <td className={emphasis === 'rank' ? 'number-blue' : undefined}>#{row.rank}</td>
              <td>
                <ParticipantIdentity row={row} />
              </td>
              <td>{formatScore(row.predictionScore)}</td>
              <td>{row.aiQuestionBonus > 0 ? `+${formatScore(row.aiQuestionBonus)}` : '0'}</td>
              <td>{formatScore(row.totalScore)}</td>
              <td>
                <MovementChip value={row.rankDelta} />
              </td>
              <td className={emphasis === 'scoreDelta' ? 'number-blue' : undefined}>
                {formatSignedNumber(row.scoreDelta)}
              </td>
              <td>{formatHitSubmission(row.correctCount, row.submissionCount)}</td>
              <td>
                <button className="ranking-share-action" onClick={() => onShare(row)} type="button">
                  <Share2 size={14} />
                  {emphasis === 'rank' ? '生成战报' : '生成黑马卡'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DepartmentMetricExplainer({ metric }: { metric: DepartmentMetricKey }) {
  const copy: Record<DepartmentMetricKey, string> = {
    participantCount: '参赛人数 = 当前榜单里归属到该部门的人数。它不是参与率，不使用花名册总人数。',
    totalScoreSum: '总贡献分 = 该部门在榜参赛者总积分合计。适合看部门当前对榜单的整体贡献。',
    avgScorePerParticipant: '参赛者人均分 = 该部门在榜参赛者总积分 / 在榜参赛人数。适合看已参赛同事的平均表现。',
    departmentWinRate: '团队命中/提交参考 = 该部门命中场次合计 / 累计提交数合计。提交数可能包含未结算预测，只作辅助参考。',
    avgSubmissionPerParticipant: '提交投入参考 = 该部门累计提交数 / 在榜参赛人数。它不参与默认排序，只用于理解样本量。',
    aiQuestionBonusSum: 'AI 加分贡献 = 该部门在榜参赛者获得的最佳 AI 提问加分合计。适合看团队文档质量和 AI 工具实践表现。',
  };
  return <p className="metric-explainer">{copy[metric]}</p>;
}

function SelectedDepartmentPanel({
  department,
  onShare,
}: {
  department: PublicDepartmentMetric | null;
  onShare?: () => void;
}) {
  const departmentAccents = useContext(DepartmentAccentContext);

  if (!department) {
    return <p className="muted">请选择一个部门查看参赛者明细。</p>;
  }

  const participants = department.participants ?? [];
  return (
    <div className="selected-department">
      <div
        className="selected-department-head"
        style={departmentTheme(department.departmentLabel, departmentAccents[department.departmentLabel])}
      >
        <DepartmentSwatch label={department.departmentLabel} />
        <div>
          <strong>{departmentShortLabel(department.departmentLabel)}</strong>
          <span>
            {departmentParentLabel(department.departmentLabel) || '部门归属'} · {department.participantCount} 人在榜，命中/提交 {formatHitSubmission(department.correctCountSum, department.submissionCountSum)} 仅作参考
          </span>
        </div>
      </div>
      <div className="selected-department-kpis">
        <MiniKpi label="参赛者人均分" value={formatScore(department.avgScorePerParticipant)} />
        <MiniKpi label="总贡献分" value={formatScore(department.totalScoreSum)} />
        <MiniKpi label="参赛人数" value={`${department.participantCount}`} />
        <MiniKpi label="AI 加分贡献" value={`+${formatScore(department.aiQuestionBonusSum)}`} />
      </div>
      {onShare && (
        <div className="selected-department-actions">
          <button className="ranking-share-action" onClick={onShare} type="button">
            <Share2 size={14} />
            生成部门卡
          </button>
        </div>
      )}
      <DepartmentParticipantTable participants={participants} departmentLabel={department.departmentLabel} />
    </div>
  );
}

function MiniKpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="mini-kpi">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function DepartmentParticipantTable({
  participants,
  departmentLabel,
}: {
  participants: PublicDepartmentParticipant[];
  departmentLabel: string;
}) {
  if (!participants.length) {
    return <p className="muted">这个部门当前没有可展示的参赛者明细。</p>;
  }

  return (
    <div className="department-participants">
      {participants.map((participant) => (
        <div className="participant-card" key={`${departmentLabel}-${participant.displayName}`}>
          <ParticipantIdentity
            row={{ displayName: participant.displayName, departmentLabel }}
          />
          <div className="participant-card-stats">
            <span>#{participant.rank}</span>
            <strong>{formatScore(participant.totalScore)} 分</strong>
            <span>{formatHitSubmission(participant.correctCount, participant.submissionCount)} 命中/提交</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function DepartmentBars({
  rows,
  metric,
  compact = false,
  selectedLabel,
  onSelect,
}: {
  rows: PublicDepartmentMetric[];
  metric: DepartmentMetricKey;
  compact?: boolean;
  selectedLabel?: string;
  onSelect?: (row: PublicDepartmentMetric) => void;
}) {
  const departmentAccents = useContext(DepartmentAccentContext);

  if (!rows.length) {
    return <p className="muted">暂无满足展示门槛的部门数据。</p>;
  }
  const maxValue = Math.max(...rows.map((row) => departmentMetricValue(row, metric)), 1);

  return (
    <div className={compact ? 'department-list is-compact' : 'department-list'}>
      {rows.map((row, index) => {
        const rowStyle = {
          ...departmentTheme(row.departmentLabel, departmentAccents[row.departmentLabel]),
          '--bar-width': `${(departmentMetricValue(row, metric) / maxValue) * 100}%`,
        } as CSSProperties;
        const rowClassName = [
          'department-row',
          onSelect ? 'is-clickable' : '',
          selectedLabel === row.departmentLabel ? 'is-selected' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const content = (
          <>
            <span className="department-rank">#{index + 1}</span>
            <div className="department-title">
              <DepartmentSwatch label={row.departmentLabel} />
              <div>
                <strong>{departmentShortLabel(row.departmentLabel)}</strong>
                <span>
                  {row.participantCount} 人在榜 · 人均 {formatScore(row.avgScorePerParticipant)} 分 · AI +{formatScore(row.aiQuestionBonusSum)}
                </span>
              </div>
            </div>
            <div className="bar-track" aria-hidden="true">
              <span className="bar-fill" />
            </div>
            <strong className="department-value">{formatDepartmentMetric(row, metric)}</strong>
          </>
        );

        if (onSelect) {
          return (
            <button
              className={rowClassName}
              key={row.departmentLabel}
              onClick={() => onSelect(row)}
              style={rowStyle}
              type="button"
            >
              {content}
            </button>
          );
        }

        return (
          <div className={rowClassName} key={row.departmentLabel} style={rowStyle}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

function OpenMatchList({
  matches,
  expanded = false,
}: {
  matches: PublicOpenMatch[];
  expanded?: boolean;
}) {
  if (!matches.length) {
    return <p className="muted">当前没有开放比赛。</p>;
  }

  if (expanded) {
    const groups = groupMatchesByDay(matches);
    return (
      <div className="match-day-list">
        {groups.map((group) => (
          <section className="match-day-group" key={group.key}>
            <div className="match-day-head">
              <strong>{group.label}</strong>
              <span>{group.matches.length} 场比赛</span>
            </div>
            <div className="match-list is-expanded">
              {group.matches.map((match) => (
                <MatchRow expanded key={`${match.matchLabel}-${match.deadlineLabel}`} match={match} />
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="match-list">
      {matches.map((match) => (
        <MatchRow key={`${match.matchLabel}-${match.deadlineLabel}`} match={match} />
      ))}
    </div>
  );
}

function MatchRow({
  match,
  expanded = false,
}: {
  match: PublicOpenMatch;
  expanded?: boolean;
}) {
  return (
    <div className={expanded ? 'match-row is-expanded' : 'match-row'}>
      <div className="match-main">
        <FlagPair compact matchLabel={match.matchLabel} />
        <div>
          <strong>{match.matchLabel}</strong>
          <span>
            {match.stage || '未标注阶段'} · {matchStatusLabel(match.status)}
          </span>
        </div>
      </div>
      <div className="match-meta">
        <span>截止</span>
        <strong>{match.deadlineLabel || '未标注'}</strong>
        {expanded && <em>{match.submissionCount} 次提交</em>}
      </div>
      {expanded && (
        <a className="row-action" href={PROJECT_DATA_URL} rel="noreferrer" target="_blank">
          查看数据
          <ExternalLink size={14} />
        </a>
      )}
    </div>
  );
}

function FlagPair({ matchLabel, compact = false }: { matchLabel: string; compact?: boolean }) {
  const countries = countryFlagsForMatch(matchLabel);
  return (
    <span className={compact ? 'flag-pair is-compact' : 'flag-pair'} aria-hidden="true">
      {countries.map((country) => (
        <span className="flag-token" key={`${matchLabel}-${country.iso2}`} title={country.name}>
          <img alt="" src={country.src} />
          <em>{country.iso3}</em>
        </span>
      ))}
    </span>
  );
}

function MethodNote({
  payload,
  compact = false,
  minimal = false,
}: {
  payload: DashboardPayload;
  compact?: boolean;
  minimal?: boolean;
}) {
  const items = [
    { label: '参赛者', value: participantModeLabel(payload.privacy.participantNameMode) },
    { label: '部门', value: departmentModeLabel(payload.privacy.departmentNameMode) },
    { label: '访问边界', value: visibilityLabel(payload.visibility) },
    { label: '排名变化', value: baselineModeLabel(payload.baselineMode) },
    { label: '最小参赛人数', value: `${payload.privacy.minimumDepartmentParticipants}` },
    { label: '重名排除', value: `${payload.privacy.ambiguousNicknameCount}` },
  ];
  const visibleItems = minimal
    ? items.filter((item) => ['参赛者', '部门', '排名变化'].includes(item.label))
    : items;
  return (
    <div className={`${compact ? 'method-note is-compact' : 'method-note'}${minimal ? ' is-minimal' : ''}`}>
      {visibleItems.map((item) => (
        <div key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

function RailModule({
  icon,
  title,
  children,
  compact = false,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className={compact ? 'rail-module is-compact' : 'rail-module'}>
      <PanelTitle icon={icon} title={title} />
      {children}
    </section>
  );
}

function SignalRow({
  label,
  row,
  value,
}: {
  label: string;
  row?: PublicRankingRow;
  value: string;
}) {
  return (
    <div className="signal-row">
      <div>
        {label && <span>{label}</span>}
        {row ? <ParticipantIdentity row={row} /> : <strong>暂无</strong>}
      </div>
      <em>{value}</em>
    </div>
  );
}

function ParticipantIdentity({ row, compact = false }: { row: IdentityRow; compact?: boolean }) {
  const parentLabel = row.departmentLabel ? departmentParentLabel(row.departmentLabel) : '';
  return (
    <span className={compact ? 'identity-cell is-compact' : 'identity-cell'}>
      <span className="identity-main">
        <strong>{row.displayName}</strong>
        {row.departmentLabel && <DepartmentBadge label={row.departmentLabel} />}
      </span>
      {!compact && parentLabel && <span className="identity-department">{parentLabel}</span>}
    </span>
  );
}

function DepartmentBadge({ label }: { label: string }) {
  const departmentAccents = useContext(DepartmentAccentContext);

  return (
    <span className="dept-badge" style={departmentTheme(label, departmentAccents[label])} title={label}>
      <span aria-hidden="true" />
      {departmentShortLabel(label)}
    </span>
  );
}

function DepartmentSwatch({ label }: { label: string }) {
  const departmentAccents = useContext(DepartmentAccentContext);

  return (
    <span
      aria-hidden="true"
      className="department-swatch"
      style={departmentTheme(label, departmentAccents[label])}
      title={departmentShortLabel(label)}
    />
  );
}

function MetricCell({
  label,
  value,
  detail,
  tone = 'flat',
  identityStyle = 'full',
  rows = [],
  onClick,
}: {
  label: string;
  value: string;
  detail: string;
  tone?: 'up' | 'down' | 'flat';
  identityStyle?: 'full' | 'badge';
  rows?: IdentityRow[];
  onClick?: () => void;
}) {
  const className = `metric-cell tone-${tone}${onClick ? ' is-clickable' : ''}`;
  const content = (
    <>
      <span>{label}</span>
      <strong>{value}</strong>
      {rows.length > 0 && (
        <span className="metric-identities">
          {rows.slice(0, 3).map((row) =>
            identityStyle === 'badge' && row.departmentLabel ? (
              <DepartmentBadge key={`${label}-${row.displayName}`} label={row.departmentLabel} />
            ) : (
              <ParticipantIdentity compact key={`${label}-${row.displayName}`} row={row} />
            ),
          )}
          {rows.length > 3 && <em>+{rows.length - 3}</em>}
        </span>
      )}
      <small>{detail}</small>
    </>
  );

  if (onClick) {
    return (
      <button className={className} onClick={onClick} type="button">
        {content}
      </button>
    );
  }

  return (
    <div className={className}>
      {content}
    </div>
  );
}

function InfoCallout({ children }: { children: ReactNode }) {
  return (
    <div className="info-callout">
      <Info size={15} />
      <p>{children}</p>
    </div>
  );
}

function InlineAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="inline-action" onClick={onClick} type="button">
      {children}
      <ArrowRight size={14} />
    </button>
  );
}

function SectionFooter({
  count,
  total,
  label,
  onClick,
}: {
  count: number;
  total: number;
  label: string;
  onClick: () => void;
}) {
  const isPartial = count < total;
  return (
    <div className={isPartial ? 'section-footer is-partial' : 'section-footer'}>
      <span>
        {isPartial ? `已显示 ${count} / 共 ${total} ${label}` : `共 ${total} ${label}`}
      </span>
      <button onClick={onClick} type="button">
        {isPartial ? '查看全部' : '查看详情'}
        <ArrowRight size={14} />
      </button>
    </div>
  );
}

function MovementChip({ value }: { value: number }) {
  const tone = movementTone(value);
  return (
    <span className={`movement-chip tone-${tone}`}>
      <ChevronDown size={13} />
      {formatSignedInteger(value)}
    </span>
  );
}

function SegmentedControl({
  items,
  value,
  onChange,
}: {
  items: Array<{ key: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="segmented" role="tablist">
      {items.map((item) => (
        <button
          aria-selected={item.key === value}
          className={item.key === value ? 'is-selected' : ''}
          key={item.key}
          onClick={() => onChange(item.key)}
          role="tab"
          type="button"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function PanelTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="panel-title">
      {icon}
      <h2>{title}</h2>
    </div>
  );
}

function StatusChip({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <span className="status-chip">
      {icon}
      <em>{label}</em>
      <strong>{value}</strong>
    </span>
  );
}

function SystemState({
  icon,
  title,
  detail,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <div className="system-state">
      <div className="system-state-icon">{icon}</div>
      <h1>{title}</h1>
      <p>{detail}</p>
    </div>
  );
}

const departmentTonePalette: Record<DepartmentColorKey, { color: string; soft: string }> = {
  risk: { color: '#cf2f2f', soft: 'rgba(207, 47, 47, 0.12)' },
  blue: { color: '#2868f0', soft: 'rgba(40, 104, 240, 0.11)' },
  cyan: { color: '#067e9a', soft: 'rgba(6, 126, 154, 0.12)' },
  green: { color: '#17835b', soft: 'rgba(23, 131, 91, 0.12)' },
  violet: { color: '#7352d6', soft: 'rgba(115, 82, 214, 0.12)' },
  amber: { color: '#c98313', soft: 'rgba(201, 131, 19, 0.14)' },
  rose: { color: '#b3487a', soft: 'rgba(179, 72, 122, 0.12)' },
  indigo: { color: '#4357c9', soft: 'rgba(67, 87, 201, 0.12)' },
  teal: { color: '#0b8494', soft: 'rgba(11, 132, 148, 0.12)' },
  sky: { color: '#2477a8', soft: 'rgba(36, 119, 168, 0.12)' },
  emerald: { color: '#0f7d69', soft: 'rgba(15, 125, 105, 0.12)' },
  purple: { color: '#8651b8', soft: 'rgba(134, 81, 184, 0.12)' },
  gold: { color: '#b88414', soft: 'rgba(184, 132, 20, 0.14)' },
  magenta: { color: '#b1448d', soft: 'rgba(177, 68, 141, 0.12)' },
  navy: { color: '#2d5b92', soft: 'rgba(45, 91, 146, 0.12)' },
  mint: { color: '#278269', soft: 'rgba(39, 130, 105, 0.12)' },
  copper: { color: '#b45f2a', soft: 'rgba(180, 95, 42, 0.13)' },
  lime: { color: '#6f8b19', soft: 'rgba(111, 139, 25, 0.13)' },
};

function departmentTheme(label: string, accent?: DepartmentAccent): CSSProperties {
  const theme = accent ?? departmentTonePalette[departmentColorKey(label)];
  return {
    '--dept-color': theme.color,
    '--dept-soft': theme.soft,
  } as CSSProperties;
}

function groupMatchesByDay(matches: PublicOpenMatch[]): Array<{
  key: string;
  label: string;
  matches: PublicOpenMatch[];
}> {
  const groups = new Map<string, PublicOpenMatch[]>();
  for (const match of matches) {
    const key = match.deadlineLabel?.slice(0, 10) || '未标注日期';
    groups.set(key, [...(groups.get(key) ?? []), match]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, groupMatches]) => ({
      key,
      label: matchDayLabel(key),
      matches: groupMatches,
    }));
}

function matchDayLabel(key: string): string {
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return key;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${match[2]}-${match[3]} ${weekDays[date.getDay()]} 截止`;
}

function matchStatusLabel(status: string): string {
  if (status === 'open') {
    return '可参与（示例）';
  }
  if (status === 'scheduled') {
    return '未开赛（示例）';
  }
  if (status === 'closed') {
    return '已截止';
  }
  return status || '状态未标注';
}

function compactMatchLabel(matchLabel: string): string {
  const [home, away] = matchLabel.split(/\s+vs\s+/i);
  if (!home || !away) {
    return matchLabel || '比赛待确认';
  }
  return `${home.trim()} vs ${away.trim()}`;
}

function formatScore(value: number): string {
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}

function formatHitSubmission(correctCount: number, submissionCount: number): string {
  return `${correctCount}/${submissionCount}`;
}

function formatSignedNumber(value: number): string {
  if (value > 0) {
    return `+${formatScore(value)}`;
  }
  return formatScore(value);
}

function formatDepartmentMetric(row: PublicDepartmentMetric, metric: DepartmentMetricKey): string {
  if (metric === 'departmentWinRate') {
    return formatPercent(departmentMetricValue(row, metric));
  }
  if (metric === 'participantCount') {
    return `${row.participantCount}`;
  }
  return formatScore(departmentMetricValue(row, metric));
}

function participantModeLabel(mode: DashboardPayload['privacy']['participantNameMode']): string {
  return mode === 'nickname' ? '花名' : '脱敏编号';
}

function departmentModeLabel(mode: DashboardPayload['privacy']['departmentNameMode']): string {
  return mode === 'departmentDisplay' ? '部门展示名' : '聚合标签';
}

function visibilityLabel(visibility: DashboardPayload['visibility']): string {
  if (visibility === 'full') {
    return '公开完整';
  }
  if (visibility === 'internal') {
    return '受限访问';
  }
  return '只读脱敏';
}

function baselineModeLabel(mode: DashboardPayload['baselineMode']): string {
  if (mode === 'lastOfficialScoreChange') {
    return '最近结算变化';
  }
  if (mode === 'officialPreviousSnapshot') {
    return '上次变化';
  }
  if (mode === 'previousCalendarDay') {
    return '逐日变化';
  }
  if (mode === 'previousAvailableDay') {
    return '上一可用快照';
  }
  if (mode === 'apiHistory') {
    return '历史快照';
  }
  if (mode === 'sameSnapshot') {
    return '无基线';
  }
  return '上一快照';
}

function baselineComparisonDetail(mode: DashboardPayload['baselineMode']): string {
  if (mode === 'lastOfficialScoreChange') {
    return '对比最近结算前排名';
  }
  if (mode === 'officialPreviousSnapshot') {
    return '对比上次变化排名';
  }
  return mode === 'previousCalendarDay' ? '对比昨日排名' : '对比基线排名';
}

function baselineFormulaPrefix(mode: DashboardPayload['baselineMode']): string {
  if (mode === 'lastOfficialScoreChange') {
    return '最近一次结算前快照';
  }
  if (mode === 'officialPreviousSnapshot') {
    return '上次榜单变化快照';
  }
  return mode === 'previousCalendarDay' ? '上一自然日快照' : '基线快照';
}

function compactSnapshotLabel(value: string): string {
  const match = value.match(/(\d{8})T(\d{4})/);
  if (!match) {
    return value.length > 18 ? `${value.slice(0, 18)}...` : value;
  }
  return `${match[1].slice(4, 6)}/${match[1].slice(6, 8)} ${match[2].slice(0, 2)}:${match[2].slice(2, 4)}`;
}

function bucketCount(value: number): 'small' | 'medium' | 'large' {
  if (value < 5) {
    return 'small';
  }
  if (value < 50) {
    return 'medium';
  }
  return 'large';
}

export default App;
