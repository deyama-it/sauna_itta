import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { SaunaLog } from '../types/saunaLog';
import { generateXPostText } from '../utils/generateXPostText';
import { shareImage } from '../utils/shareImage';
import { useSettings } from './SettingsProvider';

type Props = { log: SaunaLog; onClose: () => void };

export function XShareDialog({ log, onClose }: Props) {
  const { colors, pattern: currentPattern } = useSettings();
  const pattern = log.pattern ?? currentPattern;
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLTextAreaElement>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string }>();
  const [error, setError] = useState('');
  const [includeMemo, setIncludeMemo] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const text = generateXPostText(log, includeMemo);
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('投稿文をコピーしました。');
    } catch {
      preview.current?.focus();
      preview.current?.select();
      setCopyStatus('自動コピーできませんでした。選択した投稿文をコピーしてください（⌘C または Ctrl+C）。');
    }
  }
  const postUrl = 'https://twitter.com/intent/tweet?' + new URLSearchParams({ text });

  useEffect(() => {
    dialog.current?.showModal();
    let disposed = false;
    let url: string | undefined;
    shareImage(log.mood, pattern).then((file) => {
      if (disposed) return;
      url = URL.createObjectURL(file);
      setPhoto({ file, url });
    }).catch(() => {
      if (!disposed) setError('画像を用意できませんでした。投稿文はコピーできます。');
    });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [log.mood, pattern]);

  // Prepare the file before the tap so the share call retains user activation.
  const data = photo && { files: [photo.file], text };
  const canShare = data && navigator.share !== undefined && navigator.canShare?.(data);
  const share = async () => {
    if (!data) return;
    try {
      await navigator.share(data);
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') return;
      setError('共有できませんでした。投稿文のコピーと画像の保存をお試しください。');
    }
  };

  const button: CSSProperties = {
    display: 'block', boxSizing: 'border-box', width: '100%', marginTop: 10,
    borderRadius: 10, padding: 12, fontSize: 16, fontWeight: 700, cursor: 'pointer',
    textDecoration: 'none', border: '1px solid ' + colors.blue, color: colors.blue,
    background: 'transparent',
  };

  return (
    <dialog
      ref={dialog}
      aria-label="記録を共有する"
      onClose={onClose}
      style={{
        boxSizing: 'border-box', width: 'min(92vw, 420px)', maxHeight: '90dvh',
        padding: 20, border: 'none', borderRadius: 18, background: colors.paper,
        color: colors.ink, fontFamily: 'sans-serif', textAlign: 'center',
        boxShadow: '0 0 0 100vmax rgba(0, 10, 35, .55)',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <strong style={{ fontSize: 20 }}>記録を共有する</strong>
        <button aria-label="閉じる" onClick={onClose}
          style={{ cursor: 'pointer', color: colors.ink, background: 'transparent',
            border: 'none', width: 44, height: 44, fontSize: 26 }}>×</button>
      </header>
      <textarea ref={preview} aria-label="投稿文" readOnly value={text}
        rows={text.split('\n').length}
        style={{ display: 'block', width: '100%', boxSizing: 'border-box', font: 'inherit',
          margin: '8px 0', padding: 14, borderRadius: 12, border: 0, background: colors.blue + '10',
          color: colors.ink, lineHeight: 1.5, maxHeight: '26dvh', resize: 'none', userSelect: 'text' }} />
      {log.memo?.trim() && (
        <label style={{ display: 'block', padding: 10, cursor: 'pointer' }}>
          <input type="checkbox" checked={includeMemo} onChange={event => {
            setIncludeMemo(event.target.checked);
            setCopyStatus('');
          }} /> ひとことメモを含める
        </label>
      )}
      {photo ? (
        <>
          <img src={photo.url} alt="投稿用のハットさん" width="104"
            style={{ display: 'block', margin: '6px auto', borderRadius: 14 }} />
          {canShare && (
            <button style={{ ...button, background: colors.fill, color: 'white' }} onClick={share}>
              画像と投稿文を共有
            </button>
          )}
        </>
      ) : !error && <p role="status">画像を準備中…</p>}
      {error && <p role="alert" style={{ color: colors.red }}>{error}</p>}
      <button style={button} onClick={copyText}>投稿文をコピー</button>
      {copyStatus && <p role="status">{copyStatus}</p>}
      {photo && <a href={photo.url} download={photo.file.name} style={button}>画像を保存</a>}
      <p style={{ fontSize: 14, lineHeight: 1.6 }}>
        {canShare && '共有先は端末のメニューから選べます。'}
        Xで開くと投稿文が入ります。画像は保存してから添付してください。
      </p>
      <a href={postUrl} target="_blank" rel="noopener noreferrer" style={button}>Xで開く</a>
    </dialog>
  );
}
