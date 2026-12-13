# CStudio — Online C Compiler

A responsive browser-based C playground built with **HTML, CSS and JavaScript**, with an optional lightweight **C++ HTTP server**. The Run button sends source code to the Piston online compiler service, so C code is compiled remotely rather than inside the browser.

## Run it quickly (no C++ server needed)

1. Extract this folder.
2. Open `index.html` in a modern browser, or use VS Code Live Server.
3. Keep an internet connection available.
4. Write C code, add optional input in **Program input**, then click **Run Code**.

The app uses the public Piston endpoint at `https://emkc.org/api/v2/piston/execute`. Availability, supported compiler versions and service limits are controlled by that service.

## Optional C++ static-file server

The included `server.cpp` is a tiny C++17 server using the single-header [cpp-httplib](https://github.com/yhirose/cpp-httplib) library.

1. Download `httplib.h` from the cpp-httplib project and put it beside `server.cpp`.
2. Install a C++ compiler (macOS: Xcode Command Line Tools).
3. From this folder, build and run:

```bash
clang++ -std=c++17 server.cpp -o cstudio-server -pthread
./cstudio-server
```

4. Open `http://localhost:8080`.

This optional server serves the files and exposes `/api/health`. The current frontend still uses Piston directly for compilation; the C++ server is a starting point if you later want to proxy the compiler API through your own backend.

## Project files

- `index.html` — page layout
- `style.css` — responsive dark interface and light theme
- `script.js` — editor controls, examples, keyboard shortcut and compiler API request
- `server.cpp` — optional C++ web server starter

## Important security note

Do not run untrusted C source directly on your own computer or a public server. A real production compiler needs strong process/container isolation, CPU and memory limits, network restrictions, request limits and abuse monitoring. This demo delegates execution to a remote compiler service and should not be used to submit secrets or private data.
