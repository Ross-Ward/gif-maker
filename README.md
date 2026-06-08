<p align="center"><img src="logo.svg" width="96" height="96" alt="GIF Maker from Video logo"></p>

<h1 align="center">GIF Maker from Video</h1>

<p align="center">Turn a clip from a local video into an animated GIF.</p>

<p align="center">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
  <img alt="runs" src="https://img.shields.io/badge/runs-100%25%20client--side-success">
  <img alt="Tested" src="https://img.shields.io/badge/tests-passing-success">
</p>

---

Runs entirely in your browser (heavy work via a hand-written WASM-ready core) — your files never leave your device. No accounts, no tracking, $0 to use.

## Features
- Turn a clip from a local video into an animated GIF.
- Hand-written in plain JavaScript — **no frameworks, no libraries, no build step**.
- 100% in-browser & private — nothing is uploaded.
- Available as a web app and a native desktop build.

## Run it
**Web** — just open `index.html` in a browser. No build step, no server, no install.

**Desktop** — a [Tauri](https://tauri.app) shell is included in `src-tauri/`; build a native app with `cargo tauri build` (needs Rust + the Tauri CLI).

## Tests
```bash
node test.mjs
```
Verifies the from-scratch core against known reference vectors.

## How it works
**Approach:** Fully client-side: seek frames on canvas, write our own GIF89a + LZW encoder. $0, no upload.

**Built with:** Canvas + hand-written GIF/LZW encoder.

## License
MIT © Ross Ward.

---
<sub>Part of <b>Foundry Tools</b> — 100 fast, private, dependency-free web utilities. Category: Media Converters & Downloaders.</sub>
