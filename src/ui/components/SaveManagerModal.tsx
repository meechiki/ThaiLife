import { useRef, useState } from 'react';
import type { GameState } from '../../domain/types.ts';

interface SaveManagerModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onExport: () => Promise<string>;
  onImport: (rawJson: string) => Promise<{ ok: true } | { ok: false; errorTh: string }>;
  onResetNewLife: () => void;
}

export function SaveManagerModal({
  open,
  state,
  onClose,
  onExport,
  onImport,
  onResetNewLife,
}: SaveManagerModalProps) {
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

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
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="pixel-card max-w-md w-full p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold">จัดการเซฟและสำรองข้อมูล</h2>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-3 py-1 text-xs bg-[var(--bg-surface-alt)]"
          >
            ปิด
          </button>
        </div>

        <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-xs space-y-1">
          <div>
            <strong>โหมดบันทึก:</strong> Hardcore Ironman (Autosave ในเบราว์เซอร์ IndexedDB)
          </div>
          <div>
            <strong>Revision ปัจจุบัน:</strong> {state.revision} · Seed: <code>{state.seed}</code>
          </div>
          <p className="text-[var(--text-muted)] pt-1">
            * เซฟในเครื่องจะหายได้หากล้างข้อมูลเบราว์เซอร์ แนะนำให้ Export ไฟล์สำรองไว้เสมอ
          </p>
        </div>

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
            📥 Export ไฟล์เซฟ (.json)
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="pixel-btn py-2 text-sm bg-[var(--accent-gold)] text-[#2E2118]"
          >
            📤 Import ไฟล์เซฟ (.json)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onResetNewLife();
              onClose();
            }}
            className="pixel-btn py-2 text-sm bg-[var(--danger)] text-white mt-2"
          >
            🔄 เริ่มชีวิตใหม่ (สุ่ม Seed ใหม่)
          </button>
        </div>
      </div>
    </div>
  );
}
