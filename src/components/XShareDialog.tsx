import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { SaunaLog } from '../types/saunaLog';
import { generateXPostText } from '../utils/generateXPostText';
import { shareImage } from '../utils/shareImage';
import { useSettings } from './SettingsProvider';

type Props = { log: SaunaLog; onClose: () => void };

export function XShareDialog({ log, onClose }: Props) {
  const { colors, pattern } = useSettings();
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string }>();
  const [error, setError] = useState('');
  const text = generateXPostText(log);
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
      if (!disposed) setError('画像を用意できませんでした。投稿文のみでXを開けます。');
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
      setError('共有できませんでした。画像を保存してXで添付してください。');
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
      aria-label="Xに投稿する"
      onClose={onClose}
      style={{
        boxSizing: 'border-box', width: 'min(92vw, 420px)', maxHeight: '90dvh',
        padding: 20, border: 'none', borderRadius: 18, background: colors.paper,
        color: colors.ink, fontFamily: 'sans-serif', textAlign: 'center',
        boxShadow: '0 0 0 100vmax rgba(0, 10, 35, .55)',
      }}
    >
      <strong style={{ fontSize: 20 }}>Xに投稿する</strong>
      {photo ? (
        <>
          <img src={photo.url} alt="投稿用のハットさん" width="128"
            style={{ display: 'block', margin: '14px auto', borderRadius: 14 }} />
          {canShare && (
            <button style={{ ...button, background: colors.fill, color: 'white' }} onClick={share}>
              画像と投稿文を共有
            </button>
          )}
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>
            {canShare && '共有先でXを選びます。手動で添付する場合は、'}
            画像を保存してからXを開き、保存した画像を添付してください。
          </p>
          <a href={photo.url} download={photo.file.name} style={button}>画像を保存</a>
        </>
      ) : !error && <p role="status">画像を準備中…</p>}
      {error && <p role="alert" style={{ color: colors.red }}>{error}</p>}
      <a href={postUrl} target="_blank" rel="noopener noreferrer" style={button}>投稿文を入れてXを開く</a>
      <button style={{ ...button, border: 'none' }} onClick={onClose}>閉じる</button>
    </dialog>
  );
}
