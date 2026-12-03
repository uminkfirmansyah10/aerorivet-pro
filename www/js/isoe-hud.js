/**
 * European Projection (ISO-E / First-Angle Projection) HUD Inspector
 * Supports synchronized live camera stream OR local engineering blueprint image upload.
 */
(function () {
  class IsoEProjectionHud {
    constructor() {
      this.stage = document.getElementById("isoeStage");
      this.video = document.getElementById("isoeVideo");
      this.imgLayer = document.getElementById("isoeImageLayer");
      this.canvas = document.getElementById("isoeCanvas");
      this.ctx = this.canvas.getContext("2d");

      this.mode = "crosshair-views";
      this.rotationDeg = 0;
      this.datumCenter = { x: 0.5, y: 0.5 };
      this.dragging = false;

      this.bindEvents();
      this.startLoop();
    }

    bindEvents() {
      document.getElementById("isoeOverlayMode").addEventListener("change", (e) => {
        this.mode = e.target.value;
      });

      const rotSlider = document.getElementById("isoeRotSlider");
      const rotText = document.getElementById("isoeRotText");
      rotSlider.addEventListener("input", () => {
        this.rotationDeg = parseFloat(rotSlider.value);
        rotText.textContent = `${this.rotationDeg.toFixed(1)}°`;
        document.getElementById("isoeAngleChip").textContent = `Sudut: ${this.rotationDeg.toFixed(1)}°`;
      });

      document.getElementById("isoeFilterSelect").addEventListener("change", (e) => {
        const val = e.target.value;
        let filterCss = "none";
        if (val === "high-contrast") filterCss = "contrast(1.65) grayscale(1)";
        if (val === "blueprint-invert") filterCss = "invert(1) contrast(1.4)";
        this.video.style.filter = filterCss;
        this.imgLayer.style.filter = filterCss;
      });

      document.getElementById("btnIsoeLiveCam").addEventListener("click", async () => {
        this.imgLayer.classList.add("hidden");
        this.video.classList.remove("hidden");
        await window.cameraHub.startAndAttach(this.video, "tab-isoe");
      });

      document.getElementById("isoeFileInput").addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        this.imgLayer.src = url;
        this.imgLayer.classList.remove("hidden");
        this.video.classList.add("hidden");
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.updateDatumFromPointer(e);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (this.dragging) this.updateDatumFromPointer(e);
      });
      window.addEventListener("pointerup", () => {
        this.dragging = false;
      });
    }

    updateDatumFromPointer(e) {
      const rect = this.canvas.getBoundingClientRect();
      this.datumCenter.x = Math.max(0.15, Math.min(0.85, (e.clientX - rect.left) / rect.width));
      this.datumCenter.y = Math.max(0.15, Math.min(0.85, (e.clientY - rect.top) / rect.height));
    }

    draw() {
      const rect = this.stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (this.canvas.width !== Math.round(rect.width) || this.canvas.height !== Math.round(rect.height)) {
          this.canvas.width = Math.round(rect.width);
          this.canvas.height = Math.round(rect.height);
        }
      }

      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cx = this.datumCenter.x * w;
      const cy = this.datumCenter.y * h;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((this.rotationDeg * Math.PI) / 180);

      if (this.mode === "blueprint-grid") {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
        ctx.lineWidth = 1;
        const step = 25;
        for (let x = -w; x <= w; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, -h);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = -h; y <= h; y += step) {
          ctx.beginPath();
          ctx.moveTo(-w, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }

      // Main orthogonal datum axes
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(-w, 0);
      ctx.lineTo(w, 0);
      ctx.moveTo(0, -h);
      ctx.lineTo(0, h);
      ctx.stroke();
      ctx.setLineDash([]);

      if (this.mode === "crosshair-views") {
        // European First-Angle Projection View Zone Guides
        const boxW = Math.min(w, h) * 0.28;
        const boxH = boxW * 0.72;
        const gap = 14;

        ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
        ctx.lineWidth = 1.3;
        ctx.font = "bold 10px monospace";
        ctx.fillStyle = "#38bdf8";

        // Center: FRONT VIEW
        ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
        ctx.fillText("FRONT (DEPAN)", -boxW / 2 + 4, -boxH / 2 + 12);

        // Below: TOP VIEW (ISO-E rule)
        ctx.strokeRect(-boxW / 2, boxH / 2 + gap, boxW, boxH * 0.65);
        ctx.fillText("TOP (ATAS)", -boxW / 2 + 4, boxH / 2 + gap + 12);

        // Above: BOTTOM VIEW (ISO-E rule)
        ctx.strokeRect(-boxW / 2, -boxH / 2 - gap - boxH * 0.65, boxW, boxH * 0.65);
        ctx.fillText("BOTTOM (BAWAH)", -boxW / 2 + 4, -boxH / 2 - gap - 4);

        // Right: LEFT VIEW (ISO-E rule)
        ctx.strokeRect(boxW / 2 + gap, -boxH / 2, boxW * 0.65, boxH);
        ctx.fillText("LEFT", boxW / 2 + gap + 4, -boxH / 2 + 12);

        // Left: RIGHT VIEW (ISO-E rule)
        ctx.strokeRect(-boxW / 2 - gap - boxW * 0.65, -boxH / 2, boxW * 0.65, boxH);
        ctx.fillText("RIGHT", -boxW / 2 - gap - boxW * 0.65 + 4, -boxH / 2 + 12);
      } else if (this.mode === "protractor") {
        const radius = Math.min(w, h) * 0.34;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        for (let deg = 0; deg < 360; deg += 15) {
          const rad = (deg * Math.PI) / 180;
          const inner = deg % 45 === 0 ? radius - 12 : radius - 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
          ctx.lineTo(Math.cos(rad) * radius, Math.sin(rad) * radius);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    startLoop() {
      const step = () => {
        if (document.getElementById("tab-isoe").classList.contains("active")) {
          this.draw();
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  window.isoeHud = new IsoEProjectionHud();
})();
