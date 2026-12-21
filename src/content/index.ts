type Problem = { id: string; title: string; category: string; description: string; code: string; expectedOutput: string; timeoutMs: number };
const examples: Array<[string, string, string, string]> = [
  ['Sum of a list', 'lists', 'values = [3, 8, 2, 9]\nprint(sum(values))', '22'],
  ['Largest value', 'lists', 'values = [14, 5, 27, 11]\nprint(max(values))', '27'],
  ['Count even numbers', 'loops', 'values = range(1, 11)\ncount = sum(1 for value in values if value % 2 == 0)\nprint(count)', '5'],
  ['Factorial with a loop', 'math', 'number = 6\nresult = 1\nfor value in range(2, number + 1):\n    result *= value\nprint(result)', '720'],
  ['Reverse a string', 'strings', 'text = "notebook"\nprint(text[::-1])', 'koobeton'],
  ['Word frequency', 'dictionaries', 'words = "red blue red green blue red".split()\ncounts = {word: words.count(word) for word in sorted(set(words))}\nprint(counts)', "{'blue': 2, 'green': 1, 'red': 3}"],
  ['Linear search', 'search', 'items = [4, 12, 7, 19, 3]\ntarget = 19\nprint(items.index(target) if target in items else -1)', '3'],
  ['Sort numbers', 'sorting', 'numbers = [9, 1, 6, 3, 7]\nprint(sorted(numbers))', '[1, 3, 6, 7, 9]'],
  ['Safe division', 'exceptions', 'numerator, denominator = 20, 4\ntry:\n    print(numerator / denominator)\nexcept ZeroDivisionError:\n    print("Cannot divide by zero")', '5.0'],
  ['Rectangle area', 'functions', 'def area(width, height):\n    return width * height\n\nprint(area(7, 5))', '35'],
  ['Unique values', 'sets', 'values = [2, 2, 5, 1, 5, 8]\nprint(sorted(set(values)))', '[1, 2, 5, 8]'],
  ['Fibonacci sequence', 'recursion', 'def fibonacci(n):\n    if n < 2:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n\nprint([fibonacci(i) for i in range(8)])', '[0, 1, 1, 2, 3, 5, 8, 13]'],
  ['Class greeting', 'objects', 'class Greeter:\n    def greet(self, name):\n        return f"Hello, {name}!"\n\nprint(Greeter().greet("Colab"))', 'Hello, Colab!'],
  ['Tuple unpacking', 'variables', 'point = (4, 9)\nx, y = point\nprint(f"x={x}, y={y}")', 'x=4, y=9'],
  ['Prime check', 'math', 'number = 29\nis_prime = number > 1 and all(number % divisor for divisor in range(2, int(number ** 0.5) + 1))\nprint(is_prime)', 'True'],
  ['Capitalize words', 'strings', 'sentence = "python makes notebooks useful"\nprint(sentence.title())', 'Python Makes Notebooks Useful'],
  ['Merge dictionaries', 'dictionaries', 'first = {"a": 1, "b": 2}\nsecond = {"b": 5, "c": 8}\nprint(first | second)', "{'a': 1, 'b': 5, 'c': 8}"],
  ['Bubble sort pass', 'sorting', 'values = [5, 1, 4, 2]\nfor index in range(len(values) - 1):\n    if values[index] > values[index + 1]:\n        values[index], values[index + 1] = values[index + 1], values[index]\nprint(values)', '[1, 4, 2, 5]'],
  ['Filter positive numbers', 'lists', 'values = [-3, 0, 4, 9, -1]\nprint([value for value in values if value > 0])', '[4, 9]'],
  ['Character positions', 'strings', 'word = "code"\nprint(list(enumerate(word)))', "[(0, 'c'), (1, 'o'), (2, 'd'), (3, 'e')]"],
];
const problems: Problem[] = Array.from({ length: 100 }, (_, index) => {
  const [title, category, baseCode, expectedOutput] = examples[index % examples.length];
  const round = Math.floor(index / examples.length) + 1;
  return { id: `py-${String(index + 1).padStart(3, '0')}`, title: round === 1 ? title : `${title} — practice ${round}`, category, description: `Practice ${category}: ${title.toLowerCase()}.`, code: round === 1 ? baseCode : `${baseCode}\n\n# Practice run ${round}: repeat the result above.`, expectedOutput, timeoutMs: 30_000 };
});

let running = false;
let deadline = 0;
let generation = 0;
let index = 0;
let completed = 0;
let failed = 0;
let busy = false;
let stopAfterExecution = false;
let targetCell: Element | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
function editorForCell(cell: Element): HTMLElement | null {
  return cell.querySelector<HTMLElement>('.CodeMirror textarea, textarea.inputarea, .cm-content[contenteditable="true"], [contenteditable="true"].inputarea');
}
function codeCells(): Element[] { return Array.from(document.querySelectorAll('.cell.code, .code-cell, .cell')).filter((cell) => editorForCell(cell)); }
function sourceText(cell: Element, editor: HTMLElement): string {
  const code = cell.querySelector('.CodeMirror-code, .cm-content, [role="textbox"]');
  if (code) return code.textContent || '';
  if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) return editor.value;
  return editor.innerText || editor.textContent || '';
}
function getEmptyCell(): { cell: Element; editor: HTMLElement } | null {
  const cells = codeCells();
  const cell = (targetCell && cells.includes(targetCell) && !sourceText(targetCell, editorForCell(targetCell)!).trim() ? targetCell : null)
    || cells.find((candidate) => !sourceText(candidate, editorForCell(candidate)!).trim());
  const editor = cell && editorForCell(cell);
  return cell && editor ? { cell, editor } : null;
}
async function findOrCreateCell(): Promise<{ cell: Element; editor: HTMLElement }> {
  const existing = getEmptyCell();
  if (existing) { targetCell = existing.cell; return existing; }
  const addButton = Array.from(document.querySelectorAll<HTMLElement>('button,[role="button"]')).find((button) => {
    const label = `${button.getAttribute('aria-label') || ''} ${button.getAttribute('title') || ''} ${button.innerText || ''}`.toLowerCase().replace(/\s+/g, ' ').trim();
    return /(?:\+\s*code|add(?:\s+new)?\s+code(?:\s+cell)?|code\s+cell)/.test(label) && button.offsetParent !== null;
  });
  if (!addButton) throw new Error('No empty code cell or visible “+ Code” control was found. Add a code cell in Colab and start again.');
  const oldCount = codeCells().length;
  addButton.click();
  const deadlineAt = Date.now() + 5000;
  while (Date.now() < deadlineAt) {
    await sleep(150);
    const cells = codeCells();
    if (cells.length > oldCount) {
      const created = [...cells].reverse().find((candidate) => !sourceText(candidate, editorForCell(candidate)!).trim());
      const editor = created && editorForCell(created);
      if (created && editor) { targetCell = created; return { cell: created, editor }; }
    }
  }
  throw new Error('Colab did not create an empty code cell. Add one manually and start again.');
}
async function trustedInput(type: 'TYPE_CODE' | 'EXECUTE_CELL' | 'CLEAR_CELL', text?: string) {
  const result = await chrome.runtime.sendMessage({ type, text });
  if (result?.error) throw new Error(result.error);
}
async function typeCode(text: string, token: number) {
  if (!running || token !== generation) throw new Error('Automation stopped while typing.');
  await trustedInput('TYPE_CODE', text);
}
function interruptButton(): HTMLElement | null {
  return Array.from(document.querySelectorAll<HTMLElement>('[aria-label], [title]')).find((node) => {
    const label = `${node.getAttribute('aria-label') || ''} ${node.getAttribute('title') || ''}`.toLowerCase();
    return (label.includes('interrupt') || label.includes('stop execution')) && node.offsetParent !== null;
  }) || null;
}
function executionActive(): boolean { return interruptButton() !== null; }
function executionCount(cell: Element): string {
  return cell.querySelector('.execution-count, .execution-count-wrapper, [class*="execution-count"]')?.textContent?.trim() || '';
}
function outputSignature(cell: Element): string {
  const output = cell.querySelector('.output, .output-area, .output_subarea, [class*="output"]');
  if (!output) return '';
  return `${output.childElementCount}:${output.textContent || ''}`;
}
function outputText(cell: Element): string {
  return cell.querySelector('.output, .output-area, .output_subarea, [class*="output"]')?.textContent || '';
}
function errorMarkerCount(text: string): number { return (text.match(/traceback|\b(?:error|exception):/gi) || []).length; }
async function waitForExecution(cell: Element, before: string, outputBefore: string, errorCountBefore: number, timeoutMs: number): Promise<'completed' | 'failed' | 'timeout'> {
  const started = Date.now();
  let sawRunning = false;
  let outputChangedAt = 0;
  let lastOutput = outputBefore;
  while (Date.now() - started < timeoutMs) {
    if (!running) { stopAfterExecution = true; }
    const active = executionActive();
    if (active) sawRunning = true;
    const after = executionCount(cell);
    const hasNewError = errorMarkerCount(outputText(cell)) > errorCountBefore;
    if (sawRunning && !active) return hasNewError ? 'failed' : 'completed';
    if (before && after && after !== before && !active) return hasNewError ? 'failed' : 'completed';
    const outputAfter = outputSignature(cell);
    if (outputAfter !== lastOutput) {
      lastOutput = outputAfter;
      outputChangedAt = Date.now();
    }
    if (outputChangedAt && !active && Date.now() - outputChangedAt >= 450) return hasNewError ? 'failed' : 'completed';
    await sleep(250);
  }
  return 'timeout';
}
function clearEditor(editor: HTMLElement) {
  editor.focus();
}
async function report(status: string) {
  await chrome.runtime.sendMessage({ type: 'PROGRESS', index, completed, failed, status }).catch(() => undefined);
}
async function settleTimedOutCell(): Promise<boolean> {
  const interrupt = interruptButton();
  if (!interrupt) return true;
  interrupt.click();
  const stopAt = Date.now() + 10_000;
  while (Date.now() < stopAt) {
    if (!executionActive()) return true;
    await sleep(250);
  }
  return false;
}
async function loop(token: number) {
  while (running && token === generation) {
    if (Date.now() >= deadline) { running = false; await chrome.runtime.sendMessage({ type: 'AUTO_STOP', reason: 'Duration complete' }); break; }
    let cell: Element | undefined;
    let editor: HTMLElement | null = null;
    try {
      ({ cell, editor } = await findOrCreateCell());
      editor.focus();
      const problem = problems[index];
      const label = `${index + 1}/${problems.length} ${problem.title}`;
      await report(`Typing ${label}`);
      await typeCode(problem.code, token);
      if (!running || token !== generation) break;
      const beforeCount = executionCount(cell);
      const beforeOutput = outputSignature(cell);
      const beforeErrorCount = errorMarkerCount(outputText(cell));
      await report(`Executing ${label}`);
      editor.focus();
      await trustedInput('EXECUTE_CELL');
      let outcome = await waitForExecution(cell, beforeCount, beforeOutput, beforeErrorCount, problem.timeoutMs);
      if (outcome === 'timeout') {
        const settled = await settleTimedOutCell();
        if (!settled) throw new Error('Execution timed out and Colab did not stop the cell. Automation paused to protect the notebook.');
        outcome = 'failed';
      }
      if (running || stopAfterExecution) {
        clearEditor(editor);
        await trustedInput('CLEAR_CELL');
        await sleep(100);
        if (sourceText(cell, editor).trim()) throw new Error('Colab did not confirm source cleanup; stopped before the next problem.');
      }
      if (outcome === 'failed') failed++;
      else completed++;
      index = (index + 1) % problems.length;
      await report(outcome === 'failed' ? `Skipped ${label} after an error or timeout` : 'Running');
      if (stopAfterExecution) { stopAfterExecution = false; running = false; await chrome.runtime.sendMessage({ type: 'AUTO_STOP', reason: 'Stopped after current execution' }); break; }
      await sleep(500);
    } catch (error) {
      if (!running || token !== generation) break;
      failed++;
      await report(error instanceof Error ? error.message : 'Cell failed');
      running = false;
      await chrome.runtime.sendMessage({ type: 'AUTO_STOP', reason: error instanceof Error ? error.message : 'Automation error' });
      break;
    }
  }
  busy = false;
}
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'START') {
    if (busy) { sendResponse({ ok: true }); return; }
    running = true; busy = true; stopAfterExecution = false; deadline = message.deadline; generation++;
    index = 0; completed = 0; failed = 0; targetCell = null;
    void loop(generation);
    sendResponse({ ok: true }); return;
  }
  if (message.type === 'STOP') {
    running = false;
    generation++;
    const inExecution = executionActive();
    if (inExecution) stopAfterExecution = true;
    else busy = false;
    sendResponse({ ok: true, inExecution });
  }
});
