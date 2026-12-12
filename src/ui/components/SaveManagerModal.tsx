import { useRef, useState } from 'react';
import type { GameState } from '../../domain/types.ts';

interface SaveManagerModalProps {
  saveStatus: string;
  readOnly: boolean;
  state: GameState;
  onExport: () => Promise<string>;
  onImport: (rawJson: string) => Promise<{ ok: true } | { ok: false; errorTh: string }>;
  onResetNewLife: () => void;
}

export function SaveManagerPanel({
  saveStatus,
  readOnly,
  state,
  onExport,
  onImport,
  onResetNewLife,
}: SaveManagerModalProps) {
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    const json = await onExport();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thailife-save-rev${state.revision}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('ส่งออกไฟล์เซฟ (.json) สำเร็จ');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (readOnly || !window.confirm('นำเข้าไฟล์นี้แทนเซฟปัจจุบันหรือไม่?')) { e.target.value = ''; return; }
    const text = await file.text();
    const res = await onImport(text);
    if (res.ok) {
      setMsg('นำเข้าไฟล์เซฟสำเร็จ!');
    } else {
      setMsg(`❌ ${res.errorTh}`);
    }
    e.target.value = '';
  };

  return (
    <section className="pixel-card p-4 space-y-4">
        <h2 className="text-base font-bold">บันทึกและสำรองข้อมูล</h2>
        <p className="text-sm text-[var(--text-muted)]">สถานะ: {saveStatus} · เกมบันทึกอัตโนมัติบนเบราว์เซอร์ แนะนำให้สำรองไฟล์ก่อนล้างข้อมูลหรือเปลี่ยนเครื่อง</p>
        {msg && (
          <div className="p-2 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-xs font-semibold">
            {msg}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="pixel-btn py-2 text-sm bg-[var(--accent-green)] text-white"
          >
            ดาวน์โหลดไฟล์สำรอง (.json)
          </button>

          <button
            type="button"
            disabled={readOnly}
            onClick={() => fileRef.current?.click()}
            className="pixel-btn py-2 text-sm bg-[var(--bg-surface)]"
          >
            นำเข้าไฟล์สำรอง
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <details className="pixel-card p-2"><summary className="font-bold">เริ่มชีวิตใหม่ / ล้างเซฟ</summary><button
            type="button"
            disabled={readOnly}
            onClick={() => {
              if (window.confirm('เริ่มชีวิตใหม่และแทนที่เซฟเดิมหรือไม่?')) onResetNewLife();
            }}
            className="pixel-btn py-2 text-sm bg-[var(--bg-surface)] text-[var(--danger)] mt-2"
          >
            เริ่มชีวิตใหม่
          </button></details>
        </div>
    </section>
  );
}
