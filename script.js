
"use strict";

/* =========================================
   CSTUDIO — ONLINE C COMPILER
   Editor + Examples + Wandbox GCC API
========================================= */

const editor = document.getElementById("code");
const output = document.getElementById("output");
const runBtn = document.getElementById("runBtn");
const lineNumbers = document.getElementById("lineNumbers");
const statusLabel = document.getElementById("runStatus");
const stdin = document.getElementById("stdin");

const charCount = document.getElementById("charCount");
const unsaved = document.getElementById("unsaved");
const execTime = document.getElementById("execTime");
const toastElement = document.getElementById("toast");

const resetBtn = document.getElementById("resetBtn");
const copyBtn = document.getElementById("copyBtn");
const clearOutputBtn = document.getElementById("clearOutput");

const COMPILER_API = "https://wandbox.org/api/compile.json";
const COMPILER_NAME = "gcc-head-c";
const REQUEST_TIMEOUT = 30000;

const initialCode = editor.value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

editor.value = initialCode;

let isRunning = false;
let toastTimer = null;


/* =========================================
   EXAMPLES
========================================= */

const examples = {

    hello: `#include <stdio.h>

int main() {
    printf("Hello, CStudio!\\n");
    printf("Welcome to C programming.\\n");

    return 0;
}`,

    loop: `#include <stdio.h>

int main() {

    for (int i = 1; i <= 5; i++) {
        printf("Number: %d\\n", i);
    }

    return 0;
}`,

    if: `#include <stdio.h>

int main() {

    int number;

    printf("Enter a number: ");
    scanf("%d", &number);

    if (number % 2 == 0) {
        printf("Even\\n");
    } else {
        printf("Odd\\n");
    }

    return 0;
}`

};


/* =========================================
   TOAST NOTIFICATION
========================================= */

function toast(message) {

    if (!toastElement) return;

    toastElement.textContent = message;
    toastElement.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toastElement.classList.remove("show");
    }, 2200);

}


/* =========================================
   EDITOR INFORMATION
========================================= */

function updateEditorInfo() {

    const lines = editor.value.split("\n").length;

    lineNumbers.textContent = Array.from(
        { length: lines },
        (_, index) => index + 1
    ).join("\n");

    charCount.textContent =
        `${editor.value.length} characters`;

    unsaved.style.opacity =
        editor.value === initialCode ? "0" : "1";

}

editor.addEventListener("input", updateEditorInfo);

editor.addEventListener("scroll", () => {
    lineNumbers.scrollTop = editor.scrollTop;
});

updateEditorInfo();


/* =========================================
   TAB KEY AND AUTO INDENTATION
========================================= */

editor.addEventListener("keydown", event => {

    if (event.key === "Tab") {

        event.preventDefault();

        const start = editor.selectionStart;
        const end = editor.selectionEnd;

        editor.setRangeText(
            "    ",
            start,
            end,
            "end"
        );

        updateEditorInfo();

        return;
    }

    if (event.key === "Enter") {

        event.preventDefault();

        const start = editor.selectionStart;
        const beforeCursor = editor.value.slice(0, start);

        const currentLine = beforeCursor.split("\n").pop();

        const indentation = currentLine.match(/^\s*/)[0];

        const extraIndent = /[{]\s*$/.test(currentLine)
            ? "    "
            : "";

        const insertion = "\n" + indentation + extraIndent;

        editor.setRangeText(
            insertion,
            start,
            editor.selectionEnd,
            "end"
        );

        updateEditorInfo();

    }

});


/* =========================================
   RESET CODE
========================================= */

resetBtn.addEventListener("click", () => {

    if (isRunning) return;

    editor.value = initialCode;

    updateEditorInfo();

    toast("Starter code restored");

});


/* =========================================
   COPY CODE
========================================= */

copyBtn.addEventListener("click", async () => {

    try {

        await navigator.clipboard.writeText(editor.value);

        toast("Code copied to clipboard");

    } catch (error) {

        // Fallback for browsers without Clipboard API.
        editor.focus();
        editor.select();

        try {
            document.execCommand("copy");
            toast("Code copied");
        } catch {
            toast("Could not copy code");
        }

        editor.setSelectionRange(
            editor.value.length,
            editor.value.length
        );

    }

});


/* =========================================
   CLEAR OUTPUT
========================================= */

clearOutputBtn.addEventListener("click", () => {

    if (isRunning) return;

    output.textContent =
        "Your program output will appear here...";

    statusLabel.textContent = "WAITING";
    statusLabel.className = "status-label";

    execTime.textContent = "No run yet";

});


/* =========================================
   LOAD EXAMPLES
========================================= */

document.querySelectorAll("[data-example]").forEach(button => {

    button.addEventListener("click", () => {

        if (isRunning) return;

        const example = button.dataset.example;

        if (!examples[example]) return;

        editor.value = examples[example];

        updateEditorInfo();

        toast(`${button.textContent} example loaded`);

    });

});


/* =========================================
   OUTPUT HELPERS
========================================= */

function setStatus(message, type = "") {

    statusLabel.textContent = message;

    statusLabel.className = "status-label";

    if (type) {
        statusLabel.classList.add(type);
    }

}

function showOutput(message) {

    output.textContent = message || "Program finished with no output.";

}


/* =========================================
   COMPILER REQUEST
========================================= */

async function compileCode(source, input) {

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, REQUEST_TIMEOUT);

    try {

        const response = await fetch(COMPILER_API, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },

            body: JSON.stringify({

                compiler: COMPILER_NAME,

                code: source,

                stdin: input,

                options: "warning,c17"

            }),

            signal: controller.signal

        });

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Compiler returned an invalid response (HTTP ${response.status}).`
            );
        }

        if (!response.ok) {

            throw new Error(
                result.message ||
                result.error ||
                `Compiler service returned HTTP ${response.status}`
            );

        }

        return result;

    } catch (error) {

        if (error.name === "AbortError") {
            throw new Error(
                "Compilation timed out. Please try a smaller program."
            );
        }

        if (error instanceof TypeError) {
            throw new Error(
                "Network or CORS error. Check your internet connection or try again later."
            );
        }

        throw error;

    } finally {

        clearTimeout(timeout);

    }

}


/* =========================================
   RUN C PROGRAM
========================================= */

async function runCode() {

    if (isRunning) return;

    const source = editor.value;
    const input = stdin.value;

    if (!source.trim()) {

        toast("Write some C code first");

        return;

    }

    isRunning = true;

    runBtn.disabled = true;

    runBtn.textContent = "Compiling...";

    showOutput("Connecting to GCC compiler...");

    setStatus("RUNNING");

    execTime.textContent = "Please wait...";

    const startTime = performance.now();

    try {

        const result = await compileCode(source, input);

        const elapsed = Math.round(
            performance.now() - startTime
        );

        const compilerMessages =
            result.compiler_message ||
            [
                result.compiler_output,
                result.compiler_error
            ].filter(Boolean).join("\n");

        const programMessages =
            result.program_message ||
            [
                result.program_output,
                result.program_error
            ].filter(Boolean).join("\n");

        const sections = [];

        if (compilerMessages.trim()) {

            sections.push(
                "COMPILER MESSAGES:\n" + compilerMessages.trim()
            );

        }

        if (programMessages.trim()) {

            sections.push(
                "PROGRAM OUTPUT:\n" + programMessages.trim()
            );

        }

        const finalOutput = sections.join("\n\n");

        showOutput(
            finalOutput || "Program finished with no output."
        );

        const exitCode = String(result.status);

        if (exitCode === "0") {

            setStatus("SUCCESS", "success");

            toast("Program executed successfully");

        } else {

            setStatus("ERROR", "error");

            if (result.signal) {
                output.textContent +=
                    "\n\nProcess signal: " + result.signal;
            }

        }

        execTime.textContent = `${elapsed} ms`;

    } catch (error) {

        showOutput(
            "COULD NOT RUN YOUR PROGRAM\n\n" +
            error.message +
            "\n\nPlease check your connection and try again."
        );

        setStatus("ERROR", "error");

        execTime.textContent = "Request failed";

    } finally {

        isRunning = false;

        runBtn.disabled = false;

        runBtn.innerHTML =
            '<span>▶</span> Run Code <kbd>⌘ ↵</kbd>';

    }

}


/* =========================================
   RUN BUTTON
========================================= */

runBtn.addEventListener("click", runCode);


/* =========================================
   KEYBOARD SHORTCUT
   Mac: Command + Enter
   Windows/Linux: Ctrl + Enter
========================================= */

document.addEventListener("keydown", event => {

    if (
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter"
    ) {

        event.preventDefault();

        runCode();

    }

});


/* =========================================
   INITIALIZATION
========================================= */

setStatus("WAITING");

updateEditorInfo();

console.log("CStudio initialized successfully.");
