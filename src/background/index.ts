type State = { running: boolean; deadline: number | null; tabId: number | null; index: number; completed: number; failed: number; status: string };
const KEY = 'automation';
const ALARM = 'colab-auto-coder-deadline';
const inputTabs = new Set<number>();
const initial: State = { running: false, deadline: null, tabId: null, index: 0, completed: 0, failed: 0, status: 'Stopped' };

async function readState(): Promise<State> {
  const data = await chrome.storage.local.get(KEY);
  return { ...initial, ...(data[KEY] as Partial<State> | undefined) };
}
async function writeState(state: State) { await chrome.storage.local.set({ [KEY]: state }); }
async function isDebuggerAttached(tabId: number): Promise<boolean> {
  const targets = await chrome.debugger.getTargets();
  return targets.some((target) => target.tabId === tabId && target.attached);
}
async function ensureDebugger(tabId: number, allowStoppedCleanup = false) {
  const state = await readState();
  if (state.tabId !== tabId || (!state.running && !allowStoppedCleanup)) throw new Error('Automation is no longer active for this Colab tab.');
  if (!await isDebuggerAttached(tabId)) {
    try { await chrome.debugger.attach({ tabId }, '1.3'); }
    catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not reattach Colab keyboard input: ${reason}`);
    }
  }
  inputTabs.add(tabId);
}
async function detachDebugger(tabId: number | null) {
  if (tabId === null) return;
  try { if (await isDebuggerAttached(tabId)) await chrome.debugger.detach({ tabId }); } catch { /* tab may already be closed */ }
}
async function stop(reason = 'Stopped') {
  const state = await readState();
  if (state.tabId !== null) inputTabs.delete(state.tabId);
  let executing = false;
  if (state.tabId !== null) {
    const response = await chrome.tabs.sendMessage(state.tabId, { type: 'STOP', reason }).catch(() => undefined);
    executing = Boolean(response?.inExecution);
  }
  // Keep trusted input attached until an in-flight cell reaches its terminal state.
  if (!executing) await detachDebugger(state.tabId);
  await chrome.alarms.clear(ALARM);
  await writeState({ ...state, running: false, status: reason, deadline: null });
}
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message.type === 'GET_STATE') { sendResponse(await readState()); return; }
    if (message.type === 'START') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !tab.url?.startsWith('https://colab.research.google.com/')) throw new Error('Open a Google Colab notebook first.');
      const durationHours = Number(message.durationHours);
      if (!Number.isFinite(durationHours) || durationHours <= 0 || durationHours > 24) throw new Error('Enter a duration from 0.1 to 24 hours.');
      const deadline = Date.now() + durationHours * 60 * 60 * 1000;
      const state: State = { ...initial, running: true, deadline, tabId: tab.id, status: 'Running' };
      await writeState(state);
      await chrome.alarms.create(ALARM, { when: deadline });
      try {
        await chrome.debugger.attach({ tabId: tab.id }, '1.3');
        inputTabs.add(tab.id);
        await chrome.tabs.sendMessage(tab.id, { type: 'START', deadline });
      }
      catch { await stop('Could not connect to Colab. Refresh the notebook and try again.'); throw new Error('Could not connect to the Colab notebook. Refresh it and try again.'); }
      sendResponse(state); return;
    }
    if (message.type === 'STOP') { await stop('Stopped by user'); sendResponse(await readState()); return; }
    if (message.type === 'PROGRESS') {
      const state = await readState();
      if (state.running) await writeState({ ...state, index: message.index, completed: message.completed, failed: message.failed, status: message.status });
      sendResponse({ ok: true }); return;
    }
    if (message.type === 'TYPE_CODE' || message.type === 'EXECUTE_CELL' || message.type === 'CLEAR_CELL') {
      const tabId = sender.tab?.id;
      if (tabId === undefined) throw new Error('Colab tab identity was lost. Restart the extension.');
      await ensureDebugger(tabId, message.type === 'CLEAR_CELL');
      if (message.type === 'TYPE_CODE') {
        const source = String(message.text || '');
        for (const char of source) {
          if (!inputTabs.has(tabId)) throw new Error('Typing stopped.');
          await chrome.debugger.sendCommand({ tabId }, 'Input.insertText', { text: char });
          const delay = char === '\n'
            ? 280 + Math.random() * 300
            : '.,:;()[]{}"\'='.includes(char)
              ? 110 + Math.random() * 150
              : char === ' ' ? 45 + Math.random() * 75 : 65 + Math.random() * 115;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      } else if (message.type === 'EXECUTE_CELL') {
        await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, modifiers: 8 });
        await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, modifiers: 8 });
      } else {
        await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
        await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
        await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
        await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
      }
      sendResponse({ ok: true }); return;
    }
    if (message.type === 'AUTO_STOP') { await stop(message.reason || 'Finished'); sendResponse({ ok: true }); }
  })().catch((error) => sendResponse({ error: error instanceof Error ? error.message : String(error) }));
  return true;
});
chrome.alarms.onAlarm.addListener((alarm) => { if (alarm.name === ALARM) void stop('Duration complete'); });
chrome.runtime.onStartup.addListener(() => { void readState().then((s) => { if (s.running && s.deadline && s.deadline <= Date.now()) return stop('Duration complete'); }); });
