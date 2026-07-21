import { useEffect, useRef, useState } from 'react';
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  canvasToPngBlob,
  downloadShareCard,
  drawShareCard,
} from './shareCardCanvas';
import type { ShareCardModel } from './shareCardModel';

type DialogStatus = 'idle' | 'rendering' | 'ready' | 'copied' | 'copyBlocked' | 'saved' | 'error';
type TrackEvent = 'share_card_download' | 'share_card_native' | 'share_card_copy_link';
type ShareMethod = 'download' | 'native' | 'link';

export function ShareCardDialog({
  model,
  onClose,
  onTrack,
}: {
  model: ShareCardModel | null;
  onClose: () => void;
  onTrack: (event: TrackEvent, method: ShareMethod) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blobRef = useRef<Blob | null>(null);
  const renderVersionRef = useRef(0);
  const [status, setStatus] = useState<DialogStatus>('rendering');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!model || !canvas) {
      return;
    }

    let isCurrent = true;
    const renderVersion = renderVersionRef.current + 1;
    renderVersionRef.current = renderVersion;
    blobRef.current = null;
    setStatus('rendering');

    void (async () => {
      try {
        await drawShareCard(canvas, model, () => isCurrent && renderVersion === renderVersionRef.current);
        if (!isCurrent || renderVersion !== renderVersionRef.current) {
          return;
        }
        const blob = await canvasToPngBlob(canvas);
        if (isCurrent && renderVersion === renderVersionRef.current) {
          blobRef.current = blob;
          setStatus('ready');
        }
      } catch {
        if (isCurrent && renderVersion === renderVersionRef.current) {
          setStatus('error');
        }
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [model]);

  useEffect(() => {
    if (!model) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [model, onClose]);

  if (!model) {
    return null;
  }

  const activeModel = model;
  const isRendering = status === 'idle' || status === 'rendering';

  function handleSave() {
    if (!saveShareCard(blobRef.current, activeModel.filename)) {
      setStatus('error');
      return;
    }

    onTrack('share_card_download', 'download');
    setStatus('saved');
  }

  async function handleCopyLink() {
    const copied = await copyText(activeModel.shareUrl);
    if (!copied) {
      setStatus('copyBlocked');
      return;
    }
    onTrack('share_card_copy_link', 'link');
    setStatus('copied');
  }

  return (
    <div className="share-dialog-backdrop" onMouseDown={onClose} role="presentation">
      <section
        aria-labelledby="share-card-title"
        aria-modal="true"
        className="share-dialog"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="share-dialog-head">
          <div>
            <span>分享卡预览</span>
            <h2 id="share-card-title">{activeModel.title}</h2>
          </div>
          <button aria-label="关闭分享卡" autoFocus className="share-dialog-close" onClick={onClose} type="button">
            ×
          </button>
        </div>

        <canvas
          aria-label={`${activeModel.title} 分享卡预览`}
          aria-busy={isRendering}
          className="share-card-canvas"
          height={SHARE_CARD_HEIGHT}
          ref={canvasRef}
          width={SHARE_CARD_WIDTH}
        />

        <div className="share-dialog-actions">
          <button className="share-dialog-primary" disabled={isRendering} onClick={handleSave} type="button">
            {isRendering ? '图片生成中' : '保存图片'}
          </button>
          <button onClick={handleCopyLink} type="button">
            复制榜单链接
          </button>
        </div>
        {status === 'copyBlocked' && (
          <label className="share-link-fallback">
            <span>完整榜单链接（可手动复制）</span>
            <input
              aria-label="完整榜单链接"
              onFocus={(event) => event.currentTarget.select()}
              readOnly
              value={activeModel.shareUrl}
            />
          </label>
        )}
        <p aria-live="polite" className="share-dialog-status">
          {shareStatusMessage(status)}
        </p>
      </section>
    </div>
  );
}

export function shareStatusMessage(status: DialogStatus): string {
  if (status === 'rendering') {
    return '正在生成赛事分享图片…';
  }
  if (status === 'ready') {
    return '图片已生成，点击“保存图片”即可下载到本机后转发。';
  }
  if (status === 'copied') {
    return '榜单链接已复制。';
  }
  if (status === 'copyBlocked') {
    return '复制受限，请长按或选中下方链接后发送。';
  }
  if (status === 'saved') {
    return '已开始保存 PNG，可从浏览器下载列表发送到微信。';
  }
  if (status === 'error') {
    return '暂时无法完成此操作，请尝试下载图片或稍后重试。';
  }
  return '';
}

export function saveShareCard(
  blob: Blob | null,
  filename: string,
  download: (blob: Blob, filename: string) => void = downloadShareCard,
): boolean {
  if (!blob) {
    return false;
  }
  download(blob, filename);
  return true;
}

async function copyText(value: string): Promise<boolean> {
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
