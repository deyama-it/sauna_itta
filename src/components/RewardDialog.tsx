import { useEffect, useRef } from 'react';
import { moodImages, patterns } from '../constants/appearance';
import { HatImage } from './HatImage';
import { useSettings } from './SettingsProvider';

export function RewardDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { reward, showReward, colors, saving, update, error } = useSettings();
  useEffect(() => {
    const node = dialog.current;
    if (reward) node?.showModal();
    return () => node?.close();
  }, [reward]);

  if (!reward) return null;
  return (
    <dialog ref={dialog} className="reward" aria-labelledby="reward-title"
      onCancel={() => showReward()} style={{ background: colors.paper, color: colors.ink }}>
      <style>{`
        .reward { width:min(82vw,340px); padding:26px 14px 12px; border:0; border-radius:24px; text-align:center; }
        .reward::backdrop { background:#06133399 }
        .reward h2 { font-size:clamp(16px,4.8vw,21px); margin:0 }
        .reward button { display:block; width:94%; margin:4px auto; border:0; border-radius:14px;
          background:transparent; color:inherit; font-size:16px; font-weight:700; min-height:48px; cursor:pointer }
        .reward i { position:absolute; top:50px; width:7px; height:13px; opacity:0; pointer-events:none }
        @media (prefers-reduced-motion:no-preference) {
          .reward i { animation:fall 1.5s ease-in }
          .reward figure { animation:pop .55s ease-out }
        }
        @keyframes pop { from {transform:scale(.45)} 70% {transform:scale(1.12)} }
        @keyframes fall { 5%,65% {opacity:1} to {transform:translateY(235px) rotate(540deg);opacity:0} }
      `}</style>
      <h2 id="reward-title">新しいデザインをゲット！</h2>
      <figure style={{ margin: '14px auto', fontWeight: 800, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <HatImage source={moodImages.good} preview={reward}
          style={{ width: 152, height: 152, alignSelf: 'center' }} />
        <figcaption>{patterns[reward]}</figcaption>
      </figure>
      {Array.from({ length: 27 }, (_, i) => (
        <i key={i} aria-hidden style={{ left: ((i % 2 ? 86 : 1) + i * 7 % 11) + '%',
          background: ['#287afa', '#fa4531', '#ffc626'][i % 3],
          animationDelay: (i * 13 % 23) * 24 + 'ms' }} />
      ))}
      {error && <p role="alert">{error}</p>}
      <button disabled={saving} style={{ color: 'white', background: colors.fill }}
        onClick={async () => { if (await update({ pattern: reward })) showReward(); }}>
        さっそく着替える
      </button>
      <button disabled={saving} onClick={() => showReward()}>あとで</button>
    </dialog>
  );
}
