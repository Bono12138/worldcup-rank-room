import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ShareCardModel } from './shareCardModel';
import { saveShareCard, ShareCardDialog, shareStatusMessage } from './ShareCardDialog';

const model: ShareCardModel = {
  kind: 'participant',
  eyebrow: '个人战报',
  title: '星河 本期战报',
  subtitle: '赛事预测情报站',
  highlight: { label: '当前排名', value: '#2' },
  stats: [{ label: '累计积分', value: '24 分' }],
  snapshotLabel: '数据更新：2026-07-17',
  visibility: 'full',
  filename: 'worldcup-rank-room-participant-20260717.png',
  shareText: '看看我的赛事竞猜战报',
  shareUrl: 'https://example.test/',
};

describe('ShareCardDialog', () => {
  it('renders an accessible preview and all three delivery actions', () => {
    const markup = renderToStaticMarkup(
      <ShareCardDialog model={model} onClose={vi.fn()} onTrack={vi.fn()} />,
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('星河 本期战报 分享卡预览');
    expect(markup).toContain('图片生成中');
    expect(markup).not.toContain('下载 PNG');
    expect(markup).toContain('复制榜单链接');
    expect(markup).toContain('图片生成中');
    expect(markup).not.toContain('bono-wechat-qr.png');
  });

  it('gives a manual-copy recovery message when browser clipboard access is blocked', () => {
    expect(shareStatusMessage('copyBlocked')).toBe('复制受限，请长按或选中下方链接后发送。');
    expect(shareStatusMessage('rendering')).toBe('正在生成赛事分享图片…');
    expect(shareStatusMessage('ready')).toContain('保存图片');
    expect(shareStatusMessage('saved')).toContain('已开始保存 PNG');
  });

  it('saves a completed PNG through the supplied downloader', () => {
    const blob = new Blob(['card'], { type: 'image/png' });
    const download = vi.fn();

    expect(saveShareCard(blob, 'event.png', download)).toBe(true);
    expect(download).toHaveBeenCalledWith(blob, 'event.png');
  });

  it('does not claim a save when the PNG is not ready', () => {
    const download = vi.fn();

    expect(saveShareCard(null, 'event.png', download)).toBe(false);
    expect(download).not.toHaveBeenCalled();
  });
});
