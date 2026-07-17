import type { EventShareDetail, ShareCardModel, ShareCardStat } from './shareCardModel';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;
export const EVENT_SHARE_LEADER_LIMIT = 3;
export const EVENT_SHARE_DEPARTMENT_LIMIT = 3;
export const EVENT_SHARE_CARD_TITLE = '2026 国际足球赛事（演示）';

export type ShareDelivery = 'native' | 'download';

const CARD_FONT = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
export function shareDeliveryFor(capabilities: {
  hasShare: boolean;
  canShareFile: boolean;
}): ShareDelivery {
  return capabilities.hasShare && capabilities.canShareFile ? 'native' : 'download';
}

export async function drawShareCard(
  canvas: HTMLCanvasElement,
  model: ShareCardModel,
  shouldRender: () => boolean = () => true,
): Promise<void> {
  if (!shouldRender()) {
    return;
  }

  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('浏览器不支持图片绘制');
  }

  context.fillStyle = '#8f1018';
  context.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);
  drawWarmBackdrop(context);

  const eventDetails = model.eventDetails;
  if (model.kind === 'event' && eventDetails) {
    drawEventShareCard(context, model, eventDetails);
    return;
  }

  drawRoundedRect(context, 48, 48, 984, 1254, 54);
  context.fillStyle = 'rgba(29, 16, 19, 0.95)';
  context.fill();

  drawMascotFallback(context);

  drawCopyPanel(context);

  context.fillStyle = '#ff8d80';
  context.font = `760 27px ${CARD_FONT}`;
  context.fillText(model.eyebrow, 104, 150);

  context.fillStyle = '#fff9f5';
  context.font = `760 60px ${CARD_FONT}`;
  const titleBottom = drawWrappedText(context, model.title, 104, 238, 540, 74, 2);

  context.fillStyle = '#dfc9c5';
  context.font = `500 26px ${CARD_FONT}`;
  const subtitleBottom = drawWrappedText(context, model.subtitle, 104, titleBottom + 34, 520, 38, 2);

  const highlightTop = Math.max(subtitleBottom + 54, 420);
  drawHighlight(context, model, highlightTop);
  drawStats(context, model.stats, highlightTop + 220);
  drawFooter(context, model);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      reject(new Error('无法生成分享图片'));
    }, 'image/png');
  });
}

export function downloadShareCard(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function nativeShareSupported(blob: Blob, filename: string): boolean {
  if (typeof navigator === 'undefined' || typeof File === 'undefined' || !navigator.share) {
    return false;
  }

  if (!navigator.canShare) {
    return false;
  }

  try {
    const file = new File([blob], filename, { type: 'image/png' });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function nativeShareCard(blob: Blob, model: ShareCardModel): Promise<void> {
  const file = new File([blob], model.filename, { type: 'image/png' });
  await navigator.share({
    files: [file],
    title: model.title,
    text: model.shareText,
    url: model.shareUrl,
  });
}

function drawWarmBackdrop(context: CanvasRenderingContext2D): void {
  const glow = context.createRadialGradient(120, 106, 0, 120, 106, 1080);
  glow.addColorStop(0, '#ffdfc9');
  glow.addColorStop(0.34, '#e94b43');
  glow.addColorStop(0.76, '#a91722');
  glow.addColorStop(1, '#6d0e17');
  context.fillStyle = glow;
  context.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  context.save();
  context.globalAlpha = 0.18;
  context.strokeStyle = '#fff0e7';
  context.lineWidth = 3;
  for (let offset = -300; offset <= 780; offset += 108) {
    context.beginPath();
    context.arc(960, 290, 740 + offset / 4, Math.PI * 0.9, Math.PI * 1.55);
    context.stroke();
  }
  context.restore();
}

function drawEventShareCard(
  context: CanvasRenderingContext2D,
  model: ShareCardModel,
  eventDetails: EventShareDetail,
): void {
  drawRoundedRect(context, 48, 48, 984, 1254, 54);
  context.fillStyle = 'rgba(29, 16, 19, 0.96)';
  context.fill();

  drawEventCopyPanel(context);
  drawEventMascotFallback(context);

  context.fillStyle = '#ff9a8e';
  context.font = `760 28px ${CARD_FONT}`;
  context.fillText('2026 国际足球赛事', 104, 142);
  context.font = `700 25px ${CARD_FONT}`;
  context.fillText('（公开演示数据）', 104, 174);

  context.fillStyle = '#fff9f5';
  context.font = `780 64px ${CARD_FONT}`;
  context.fillText(model.title, 104, 248);

  context.fillStyle = '#dfc9c5';
  context.font = `500 24px ${CARD_FONT}`;
  drawWrappedText(context, model.subtitle, 104, 298, 470, 34, 2);

  drawEventHighlight(context, model, 354);
  drawEventFacts(context, model.stats, 516);
  drawEventRankPanel(
    context,
    '总榜前三',
    eventDetails.leaders.slice(0, EVENT_SHARE_LEADER_LIMIT),
    104,
    672,
    410,
    360,
  );
  drawBusinessDepartmentPanel(
    context,
    '业务部门人均得分 TOP3',
    eventDetails.businessDepartments.slice(0, EVENT_SHARE_DEPARTMENT_LIMIT),
    536,
    672,
    440,
    360,
  );
  drawFooter(context, model);
}

function drawEventCopyPanel(context: CanvasRenderingContext2D): void {
  const gradient = context.createLinearGradient(48, 0, 740, 0);
  gradient.addColorStop(0, 'rgba(29, 16, 19, 0.99)');
  gradient.addColorStop(0.72, 'rgba(29, 16, 19, 0.91)');
  gradient.addColorStop(1, 'rgba(29, 16, 19, 0)');
  context.fillStyle = gradient;
  context.fillRect(48, 48, 720, 590);
}

function drawEventMascotFallback(context: CanvasRenderingContext2D): void {
  context.save();
  context.translate(806, 340);
  context.scale(0.74, 0.74);
  context.fillStyle = '#e83f3f';
  context.beginPath();
  context.arc(0, 0, 150, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#161115';
  for (const [x, y, radius] of [
    [-64, -62, 24],
    [64, -50, 21],
    [-82, 50, 18],
    [78, 62, 20],
  ]) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawEventHighlight(context: CanvasRenderingContext2D, model: ShareCardModel, top: number): void {
  drawRoundedRect(context, 104, top, 438, 136, 26);
  context.fillStyle = '#fff1ea';
  context.fill();

  context.fillStyle = '#d7242d';
  context.fillRect(104, top, 8, 136);

  context.fillStyle = '#7c302e';
  context.font = `700 22px ${CARD_FONT}`;
  context.fillText(model.highlight.label, 138, top + 47);

  context.fillStyle = '#83131a';
  drawFittedText(context, model.highlight.value, 136, top + 106, 362, 54, 32, 760);
}

function drawEventFacts(context: CanvasRenderingContext2D, stats: ShareCardStat[], top: number): void {
  const facts = [stats[0], stats[1], stats[3]].filter((stat): stat is ShareCardStat => Boolean(stat));
  const cardWidth = 280;
  const gap = 14;

  facts.forEach((stat, index) => {
    const x = 104 + index * (cardWidth + gap);
    drawRoundedRect(context, x, top, cardWidth, 118, 21);
    context.fillStyle = 'rgba(48, 31, 35, 0.96)';
    context.fill();

    context.fillStyle = '#d6bfbc';
    context.font = `650 18px ${CARD_FONT}`;
    drawFittedText(context, stat.label, x + 20, top + 38, cardWidth - 40, 18, 15, 650);

    context.fillStyle = stat.tone === 'accent' ? '#ff7f72' : stat.tone === 'positive' ? '#8ce2ad' : '#fff8f4';
    drawFittedText(context, stat.value, x + 20, top + 85, cardWidth - 40, 28, 19, 760);
  });
}

function drawEventRankPanel(
  context: CanvasRenderingContext2D,
  title: string,
  leaders: EventShareDetail['leaders'],
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  drawEventPanelShell(context, title, x, y, width, height);
  if (!leaders.length) {
    drawEventPanelEmptyState(context, x, y, width, height);
    return;
  }

  leaders.forEach((leader, index) => {
    const rowY = y + 68 + index * 89;
    drawEventRowBackground(context, x + 16, rowY, width - 32, 76);
    drawEventRankBadge(context, leader.rank, x + 42, rowY + 39);

    context.fillStyle = '#fff8f4';
    drawFittedText(context, leader.displayName, x + 75, rowY + 35, width - 100, 27, 19, 760);
    context.fillStyle = '#d6bfbc';
    drawFittedText(context, leader.teamLabel, x + 75, rowY + 62, width - 100, 19, 14, 600);
  });
}

function drawBusinessDepartmentPanel(
  context: CanvasRenderingContext2D,
  title: string,
  departments: EventShareDetail['businessDepartments'],
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  drawEventPanelShell(context, title, x, y, width, height);
  if (!departments.length) {
    drawEventPanelEmptyState(context, x, y, width, height);
    return;
  }

  departments.forEach((department, index) => {
    const rowY = y + 68 + index * 89;
    drawEventRowBackground(context, x + 16, rowY, width - 32, 76);
    drawEventRankBadge(context, department.rank, x + 42, rowY + 39);

    context.fillStyle = '#fff8f4';
    drawFittedText(context, department.departmentLabel, x + 75, rowY + 35, 188, 26, 17, 760);
    context.fillStyle = '#8ce2ad';
    drawFittedText(context, department.averageScoreLabel, x + 268, rowY + 50, width - 290, 23, 15, 760);
  });
}

function drawEventPanelShell(
  context: CanvasRenderingContext2D,
  title: string,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  drawRoundedRect(context, x, y, width, height, 28);
  context.fillStyle = 'rgba(48, 31, 35, 0.98)';
  context.fill();

  context.fillStyle = '#ff9a8e';
  context.font = `760 24px ${CARD_FONT}`;
  drawFittedText(context, title, x + 24, y + 39, width - 48, 24, 17, 760);
}

function drawEventRowBackground(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  drawRoundedRect(context, x, y, width, height, 18);
  context.fillStyle = 'rgba(255, 241, 234, 0.07)';
  context.fill();
}

function drawEventRankBadge(context: CanvasRenderingContext2D, rank: number, x: number, y: number): void {
  context.fillStyle = rank === 1 ? '#f5bf54' : rank === 2 ? '#d9d9e5' : '#d38a68';
  context.beginPath();
  context.arc(x, y, 20, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#3b1718';
  context.font = `760 19px ${CARD_FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`${rank}`, x, y + 1);
  context.textAlign = 'start';
  context.textBaseline = 'alphabetic';
}

function drawEventPanelEmptyState(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  context.fillStyle = '#d6bfbc';
  context.font = `600 22px ${CARD_FONT}`;
  context.textAlign = 'center';
  context.fillText('等待更新', x + width / 2, y + height / 2 + 12);
  context.textAlign = 'start';
}

function drawMascotFallback(context: CanvasRenderingContext2D): void {
  context.save();
  context.translate(834, 382);
  context.fillStyle = '#e83f3f';
  context.beginPath();
  context.arc(0, 0, 150, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#161115';
  for (const [x, y, radius] of [
    [-64, -62, 24],
    [64, -50, 21],
    [-82, 50, 18],
    [78, 62, 20],
  ]) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = '#ffb4a9';
  context.lineWidth = 13;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(-74, -132);
  context.quadraticCurveTo(-120, -202, -140, -226);
  context.moveTo(74, -132);
  context.quadraticCurveTo(120, -202, 140, -226);
  context.stroke();
  context.restore();
}

function drawCopyPanel(context: CanvasRenderingContext2D): void {
  const gradient = context.createLinearGradient(48, 0, 720, 0);
  gradient.addColorStop(0, 'rgba(29, 16, 19, 0.99)');
  gradient.addColorStop(0.7, 'rgba(29, 16, 19, 0.95)');
  gradient.addColorStop(1, 'rgba(29, 16, 19, 0)');
  context.fillStyle = gradient;
  context.fillRect(48, 48, 700, 1000);
}

function drawHighlight(context: CanvasRenderingContext2D, model: ShareCardModel, top: number): void {
  drawRoundedRect(context, 104, top, 520, 176, 28);
  context.fillStyle = '#fff1ea';
  context.fill();

  context.fillStyle = '#d7242d';
  context.fillRect(104, top, 9, 176);

  context.fillStyle = '#7c302e';
  context.font = `700 24px ${CARD_FONT}`;
  context.fillText(model.highlight.label, 146, top + 59);

  context.fillStyle = '#83131a';
  drawFittedText(context, model.highlight.value, 142, top + 132, 434, 62, 36, 760);
}

function drawStats(context: CanvasRenderingContext2D, stats: ShareCardStat[], top: number): void {
  const visibleStats = stats.slice(0, 4);
  const cardWidth = 250;
  const cardHeight = 130;
  const gap = 14;

  visibleStats.forEach((stat, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = 104 + column * (cardWidth + gap);
    const y = top + row * (cardHeight + gap);

    drawRoundedRect(context, x, y, cardWidth, cardHeight, 23);
    context.fillStyle = 'rgba(48, 31, 35, 0.96)';
    context.fill();

    context.fillStyle = '#d6bfbc';
    context.font = `650 20px ${CARD_FONT}`;
    drawFittedText(context, stat.label, x + 22, y + 42, cardWidth - 44, 20, 16, 650);

    context.fillStyle = stat.tone === 'accent' ? '#ff7f72' : stat.tone === 'positive' ? '#8ce2ad' : '#fff8f4';
    drawFittedText(context, stat.value, x + 22, y + 94, cardWidth - 44, 36, 25, 760);
  });
}

function drawFooter(context: CanvasRenderingContext2D, model: ShareCardModel): void {
  context.strokeStyle = 'rgba(255, 237, 230, 0.22)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(104, 1150);
  context.lineTo(976, 1150);
  context.stroke();

  context.fillStyle = '#fff8f4';
  context.font = `760 25px ${CARD_FONT}`;
  context.fillText('Tournament Rank Room', 104, 1210);

  context.fillStyle = '#d9bdb9';
  context.font = `500 21px ${CARD_FONT}`;
  context.fillText(model.snapshotLabel, 104, 1250);
  context.fillText(model.shareUrl, 104, 1285);
}

function drawFittedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxFontSize: number,
  minFontSize: number,
  weight: number,
): void {
  for (let size = maxFontSize; size >= minFontSize; size -= 1) {
    context.font = `${weight} ${size}px ${CARD_FONT}`;
    if (context.measureText(text).width <= maxWidth || size === minFontSize) {
      context.fillText(text, x, y);
      return;
    }
  }
}

function drawWrappedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const lines = wrapText(context, text, maxWidth, maxLines);
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
  return y + lines.length * lineHeight;
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let line = '';

  for (const character of text) {
    const next = line + character;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = character;
      if (lines.length === maxLines) {
        break;
      }
    } else {
      line = next;
    }
  }

  if (lines.length < maxLines && line) {
    lines.push(line);
  }

  const consumed = lines.join('').length;
  if (consumed < text.length && lines.length) {
    const last = lines.length - 1;
    let truncated = `${lines[last]}…`;
    while (context.measureText(truncated).width > maxWidth && truncated.length > 1) {
      truncated = `${truncated.slice(0, -2)}…`;
    }
    lines[last] = truncated;
  }

  return lines;
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const normalizedRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + normalizedRadius, y);
  context.arcTo(x + width, y, x + width, y + height, normalizedRadius);
  context.arcTo(x + width, y + height, x, y + height, normalizedRadius);
  context.arcTo(x, y + height, x, y, normalizedRadius);
  context.arcTo(x, y, x + width, y, normalizedRadius);
  context.closePath();
}
