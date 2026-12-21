import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type State = { running: boolean; deadline: number | null; status: string; completed: number; failed: number; index: number };
const defaults: State = { running: false, deadline: null, status: 'Stopped', completed: 0, failed: 0, index: 0 };
function formatTime(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function App() {
  const [duration, setDuration] = useState('2');
  const [state, setState] = useState<State>(defaults);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const refresh = async () => { try { setState(await chrome.runtime.sendMessage({ type: 'GET_STATE' })); } catch { /* popup may close while a request completes */ } };
    void refresh();
    const timer = window.setInterval(() => { setNow(Date.now()); void refresh(); }, 1000);
    return () => clearInterval(timer);
  }, []);
  async function start() {
    setError('');
    const result = await chrome.runtime.sendMessage({ type: 'START', durationHours: Number(duration) });
    if (result?.error) setError(result.error); else setState(result);
  }
  async function stop() {
    setError('');
    const result = await chrome.runtime.sendMessage({ type: 'STOP' });
    setState(result);
  }
  const remaining = state.deadline ? Math.max(0, state.deadline - now) : 0;
  return <main>
    <header><div className="mark">CA</div><div><h1>Colab Auto Coder</h1><p>Notebook practice, on a timer</p></div></header>
    <section className="duration"><label htmlFor="hours">Automation duration</label><div className="input-wrap"><input id="hours" type="number" min="0.1" max="24" step="0.1" value={duration} disabled={state.running} onChange={(event) => setDuration(event.target.value)} /><span>hours</span></div></section>
    <section className="status-row"><span className={`dot ${state.running ? 'active' : ''}`} /><div><p className="eyebrow">STATUS</p><strong>{state.running ? state.status : state.status || 'Stopped'}</strong></div><span className="time">{state.running ? formatTime(remaining) : 'Ready'}</span></section>
    <div className="actions"><button className="start" disabled={state.running} onClick={() => void start()}><span>▶</span> Start automation</button><button className="stop" disabled={!state.running} onClick={() => void stop()}>Stop</button></div>
    <section className="progress"><span>{state.completed} completed</span><span>{state.failed} failed</span></section>
    {error && <p className="error" role="alert">{error}</p>}
    <footer>Runs local practice snippets in the active Colab notebook.</footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
