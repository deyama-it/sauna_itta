import { useEffect, useRef } from 'react';
import type { Palette } from '../constants/appearance';

export type PatternQuestion = {
  editing: boolean;
  answer: (apply: boolean | undefined) => void;
};

export function PatternDialog({ question, colors }: { question: PatternQuestion; colors: Palette }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const { editing, answer } = question;
  return (
    <dialog ref={dialog} aria-labelledby="pattern-question" onCancel={() => answer(undefined)}
      style={{ width: 'min(80vw, 340px)', border: 0, borderRadius: 20, padding: 20,
        background: colors.paper, color: colors.ink, boxShadow: '0 0 0 100vmax #06163588' }}>
      <strong id="pattern-question" style={{ fontSize: 18 }}>
        {editing ? 'この記録の柄を今の柄に変更しますか？' : '過去の記録の柄も変更しますか？'}
      </strong>
      <p style={{ lineHeight: 1.6, fontSize: 14 }}>
        {editing ? '「いいえ」で元の柄を残して編集内容を保存します。'
          : '「はい」で保存済みの全記録に反映します。「いいえ」で今後の記録だけに反映します。'}
      </p>
      <div style={{ display: 'flex', gap: 12 }}>
        {[false, true].map(apply => (
          <button key={String(apply)} onClick={() => answer(apply)}
            style={{ flex: 1, color: apply ? 'white' : colors.blue, fontSize: 16, fontWeight: 700,
              background: apply ? colors.fill : 'transparent', borderRadius: 12, minHeight: 46,
              cursor: 'pointer', border: '1px solid ' + colors.blue }}>
            {apply ? 'はい' : 'いいえ'}
          </button>
        ))}
      </div>
    </dialog>
  );
}
