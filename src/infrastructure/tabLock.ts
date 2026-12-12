const CHANNEL_NAME = 'thailife_tab_lock';

export interface TabLockHandle {
  release: () => void;
}

export function acquireTabLock(
  saveId: string,
  onConflict: () => void
): TabLockHandle {
  if (typeof BroadcastChannel === 'undefined') {
    return { release: () => {} };
  }

  const tabId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const channel = new BroadcastChannel(CHANNEL_NAME);

  channel.onmessage = (ev) => {
    const msg = ev.data as { type?: string; saveId?: string; tabId?: string };
    if (msg?.saveId !== saveId || msg?.tabId === tabId) return;

    if (msg.type === 'PING_TAB') {
      channel.postMessage({ type: 'TAB_ACTIVE', saveId, tabId });
    } else if (msg.type === 'TAB_ACTIVE') {
      onConflict();
    }
  };

  channel.postMessage({ type: 'PING_TAB', saveId, tabId });

  return {
    release: () => {
      channel.close();
    },
  };
}
