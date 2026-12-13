const editor = document.getElementById('code');
const output = document.getElementById('output');
const runBtn = document.getElementById('runBtn');
const lineNumbers = document.getElementById('lineNumbers');
const statusLabel = document.getElementById('runStatus');
const examples = {
  hello: '#include <stdio.h>\n\nint main() {\n    printf("Hello, CStudio!\\\\n");\n    return 0;\n}',
  loop: '#include <stdio.h>\n\nint main() {\n    for (int i = 1; i <= 5; i++) {\n        printf("Number: %d\\\\n", i);\n    }\n    return 0;\n}',
  if: '#include <stdio.h>\n\nint main() {\n    int number;\n    printf("Enter a number: ");\n    scanf("%d", &number);\n\n    if (number % 2 == 0) {\n        printf("Even\\\\n");\n    } else {\n        printf("Odd\\\\n");\n    }\n    return 0;\n}'
};
const initialCode = editor.value.replaceAll('&lt;', '<').replaceAll('&gt;', '>');
editor.value = initialCode;

function updateEditorInfo() {
  const lines = editor.value.split('\n').length;
  lineNumbers.textContent = Array.from({length: lines}, (_, i) => i + 1).join('\n');
  document.getElementById('charCount').textContent = `${editor.value.length} characters`;
  document.getElementById('unsaved').style.opacity = editor.value === initialCode ? '0' : '1';
}
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1800);
}
editor.addEventListener('input', updateEditorInfo);
editor.addEventListener('scroll', () => { lineNumbers.scrollTop = editor.scrollTop; });
updateEditorInfo();

document.getElementById('resetBtn').addEventListener('click', () => { editor.value = initialCode; updateEditorInfo(); toast('Starter code restored'); });
document.getElementById('copyBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(editor.value); toast('Code copied to clipboard'); }
  catch { toast('Clipboard access unavailable in this browser'); }
});
document.getElementById('clearOutput').addEventListener('click', () => { output.textContent = 'Your program output will appear here...'; output.className = ''; statusLabel.textContent = 'WAITING'; statusLabel.className = 'status-label'; document.getElementById('execTime').textContent = 'No run yet'; });
document.getElementById('themeBtn').addEventListener('click', () => document.body.classList.toggle('light'));
document.querySelectorAll('[data-example]').forEach(btn => btn.addEventListener('click', () => {
  editor.value = examples[btn.dataset.example]; updateEditorInfo(); toast(`${btn.textContent} example loaded`);
}));

async function runCode() {
  const source = editor.value;
  if (!source.trim()) { toast('Write some C code first'); return; }
  runBtn.disabled = true; runBtn.innerHTML = '<span>◌</span> Compiling...';
  output.textContent = 'Compiling and running your program...';
  statusLabel.textContent = 'RUNNING'; statusLabel.className = 'status-label';
  const start = performance.now();
  try {
    // Piston is a remote code execution service. Do not expose private data in code or stdin.
    const response = await fetch('https://emkc.org/api/v2/piston/execute', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        language: 'c',
        version: '10.2.0',
        files: [{name: 'main.c', content: source}],
        stdin: document.getElementById('stdin').value,
        compile_timeout: 10000,
        run_timeout: 3000
      })
    });
    if (!response.ok) throw new Error(`Compiler service returned HTTP ${response.status}`);
    const result = await response.json();
    const compile = result.compile || {};
    const run = result.run || {};
    const text = [compile.output, run.output, run.stderr].filter(Boolean).join('\n').trim();
    output.textContent = text || (result.message || 'Program finished with no output.');
    if (compile.code !== 0 || run.code !== 0 || compile.stderr || run.stderr) {
      statusLabel.textContent = 'CHECK RESULT'; statusLabel.className = 'status-label error';
    } else {
      statusLabel.textContent = 'SUCCESS'; statusLabel.className = 'status-label success';
    }
    document.getElementById('execTime').textContent = `${Math.round(performance.now() - start)} ms`;
  } catch (error) {
    output.textContent = `Could not reach the online compiler.\n${error.message}\n\nCheck your internet connection and try again.`;
    statusLabel.textContent = 'ERROR'; statusLabel.className = 'status-label error';
    document.getElementById('execTime').textContent = 'Request failed';
  } finally {
    runBtn.disabled = false; runBtn.innerHTML = '<span>▶</span> Run Code <kbd>⌘ ↵</kbd>';
  }
}
runBtn.addEventListener('click', runCode);
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') { event.preventDefault(); runCode(); }
});
