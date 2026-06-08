/* FOUNDRY-BUILT · GIF Maker — Foundry Tools (web). Uses GifCore.
   Build an animated GIF from images or from frames captured out of a video clip.
   Encoded with our own GIF89a + LZW writer. Everything stays in the browser. */
(function () {
  "use strict";
  const { el, download, dropzone, readFile } = RW;
  const app = document.getElementById("app");
  let frames = [], W = 320, H = 240, mode = "images";

  function render() {
    app.replaceChildren(el("div.rw-card", null,
      el("div.rw-row", { style: { marginBottom: ".7rem" } },
        tab("From images", "images"), tab("From video", "video")),
      el("div", { id: "src" }),
      el("div.rw-row", { style: { marginTop: ".8rem" } },
        el("label.rw-label", { style: { margin: 0 } }, "Width:"),
        el("input", { id: "w", type: "number", value: "320", min: "16", max: "800", style: { maxWidth: "90px" } }),
        el("label.rw-label", { style: { margin: 0 } }, "Frame delay (ms):"),
        el("input", { id: "delay", type: "number", value: "150", min: "20", step: "10", style: { maxWidth: "90px" } }),
        el("button.rw-btn", { onclick: build }, "Create GIF")),
      el("div", { id: "out", style: { textAlign: "center", marginTop: "1rem" } })));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    setMode("images");
  }
  function tab(label, m) { return el("button" + (mode === m ? ".rw-btn" : ".rw-btn.ghost"), { onclick: () => setMode(m) }, label); }
  function setMode(m) {
    mode = m; frames = [];
    document.querySelectorAll("#app .rw-btn,#app .rw-btn.ghost").forEach(() => {});
    const src = document.getElementById("src");
    if (m === "images") {
      const dz = el("div.rw-drop", null, "Drop images (each becomes a frame), or click to choose.");
      dropzone(dz, addImages, { accept: "image/*", multiple: true });
      src.replaceChildren(dz, el("div", { id: "thumbs", style: { display: "flex", gap: ".4rem", flexWrap: "wrap", marginTop: ".6rem" } }));
    } else {
      const dz = el("div.rw-drop", null, "Drop a short video, or click to choose.");
      dropzone(dz, loadVideo, { accept: "video/*" });
      src.replaceChildren(dz, el("div", { id: "vinfo", class: "rw-note", style: { marginTop: ".5rem" } }));
    }
    render2();
  }
  function render2() { /* no-op; tabs re-render via setMode */ if (mode) { document.querySelectorAll("#src").length; } }

  async function addImages(files) {
    for (const f of files) { const url = await readFile(f, "url"); const im = new Image(); await new Promise(r => { im.onload = r; im.src = url; }); frames.push(im); }
    const t = document.getElementById("thumbs");
    t.replaceChildren(...frames.map(im => el("img", { src: im.src, style: { width: "48px", height: "48px", objectFit: "cover", borderRadius: "4px", border: "1px solid var(--rw-line)" } })));
  }

  let video = null;
  async function loadVideo(files) {
    const url = URL.createObjectURL(files[0]); video = document.createElement("video"); video.src = url; video.muted = true;
    await new Promise(r => { video.onloadedmetadata = r; });
    document.getElementById("vinfo").textContent = `Video ${video.videoWidth}×${video.videoHeight}, ${video.duration.toFixed(1)}s — will sample 12 frames.`;
  }

  function frameToData(drawable, iw, ih) {
    const w = +document.getElementById("w").value || 320, h = Math.round(w * ih / iw);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    cv.getContext("2d").drawImage(drawable, 0, 0, w, h);
    return { pixels: cv.getContext("2d").getImageData(0, 0, w, h).data, w, h };
  }

  async function build() {
    const out = document.getElementById("out");
    const delay = +document.getElementById("delay").value || 150;
    let gifFrames = [];
    if (mode === "images") {
      if (!frames.length) { out.replaceChildren(el("p.rw-err", null, "Add at least one image.")); return; }
      const fd = frames.map(im => frameToData(im, im.naturalWidth, im.naturalHeight));
      W = fd[0].w; H = fd[0].h;
      gifFrames = fd.filter(f => f.w === W && f.h === H).map(f => ({ pixels: f.pixels, delay }));
    } else {
      if (!video) { out.replaceChildren(el("p.rw-err", null, "Add a video.")); return; }
      out.replaceChildren(el("p.rw-note", null, "Capturing frames…"));
      const n = 12; W = +document.getElementById("w").value || 320; H = Math.round(W * video.videoHeight / video.videoWidth);
      for (let i = 0; i < n; i++) { const t = video.duration * i / n; await new Promise(res => { video.onseeked = res; video.currentTime = t; }); gifFrames.push({ pixels: frameToData(video, video.videoWidth, video.videoHeight).pixels, delay }); }
    }
    const gif = GifCore.encode(gifFrames, W, H, { loop: 0 });
    const url = URL.createObjectURL(new Blob([gif], { type: "image/gif" }));
    out.replaceChildren(
      el("img", { src: url, style: { maxWidth: "100%", borderRadius: "8px", border: "1px solid var(--rw-line)" } }),
      el("div", { style: { marginTop: ".6rem" } }, el("button.rw-btn", { onclick: () => download(new Blob([gif], { type: "image/gif" }), "animation.gif") }, "Download GIF")),
      el("p.rw-note", null, `${gifFrames.length} frames · ${W}×${H} · ${(gif.length / 1024).toFixed(0)} KB`));
  }
  render();
})();
