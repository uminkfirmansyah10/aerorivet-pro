/**
 * Isotropic Camera Edge-Distance Detector & Zoom Calibration
 * Ensures 1:1 isotropic pixel-to-millimeter geometry regardless of screen aspect ratio
 * by projecting viewport coordinates back into native sensor pixel coordinates.
 */
(function () {
  class IsotropicEdgeInspector {
    constructor() {
      this.stage = document.getElementById("edgeStage");
      this.video = document.getElementById("edgeVideo");
      this.canvas = document.getElementById("edgeCanvas");
      this.ctx = this.canvas.getContext("2d");

      // Normalized sensor coordinates (0..1) so markers stay locked across zoom/orientation
      this.rivetNorm = { x: 0.52, y: 0.48 };
      this.edgeNorm = { x: 0.30, y: 0.48 };

      // 2-point calibration markers in normalized sensor coordinates
      this.calMode = false;
      this.calP1 = { x: 0.35, y: 0.65 };
      this.calP2 = { x: 0.65, y: 0.65 };

      this.basePxPerMm = parseFloat(localStorage.getItem("cn235_basePxPerMm") || "12.5");
      this.zoom = 1.0;
      this.frozen = false;
      this.freezeCanvas = document.createElement("canvas");
      this.draggingTarget = null;
      this.logs = [];

      this.bindEvents();
      this.startRenderLoop();
    }

    getSensorDimensions() {
      const nw = this.video.videoWidth || 1280;
      const nh = this.video.videoHeight || 960;
      return { nw, nh };
    }

    /**
     * Computes isotropic mapping between CSS viewport (cw x ch) and native sensor (nw x nh)
     * accounting for CSS `object-fit: cover` and digital zoom centered at (0.5, 0.5).
     */
    getIsotropicTransform() {
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const { nw, nh } = this.getSensorDimensions();

      // Uniform isotropic scale factor (same on X and Y!)
      const coverScale = Math.max(cw / nw, ch / nh);
      const totalScale = coverScale * this.zoom;

      const offsetX = (cw - nw * totalScale) / 2;
      const offsetY = (ch - nh * totalScale) / 2;

      return { cw, ch, nw, nh, coverScale, totalScale, offsetX, offsetY };
    }

    normToScreen(normPt) {
      const t = this.getIsotropicTransform();
      const sx = normPt.x * t.nw * t.totalScale + t.offsetX;
      const sy = normPt.y * t.nh * t.totalScale + t.offsetY;
      return { x: sx, y: sy };
    }

    screenToNorm(sx, sy) {
      const t = this.getIsotropicTransform();
      const nx = (sx - t.offsetX) / (t.nw * t.totalScale);
      const ny = (sy - t.offsetY) / (t.nh * t.totalScale);
      return {
        x: Math.max(0.02, Math.min(0.98, nx)),
        y: Math.max(0.02, Math.min(0.98, ny))
      };
    }

    getEffectivePxPerMm() {
      // Base px/mm is calibrated in native sensor pixels at 1.0x zoom
      return this.basePxPerMm;
    }

    computeEdgeMetrics() {
      const { nw, nh } = this.getSensorDimensions();
      const dxPx = (this.rivetNorm.x - this.edgeNorm.x) * nw;
      const dyPx = (this.rivetNorm.y - this.edgeNorm.y) * nh;
      const distSensorPx = Math.hypot(dxPx, dyPx);

      const edgeMm = distSensorPx / this.getEffectivePxPerMm();
      const rivetDiaMm = parseFloat(document.getElementById("edgeRivetDash").value || "3.175");
      const ratioED = rivetDiaMm > 0 ? edgeMm / rivetDiaMm : 0;

      return { edgeMm, rivetDiaMm, ratioED, distSensorPx };
    }

    apply2PointCalibration() {
      const { nw, nh } = this.getSensorDimensions();
      const dxPx = (this.calP2.x - this.calP1.x) * nw;
      const dyPx = (this.calP2.y - this.calP1.y) * nh;
      const sensorPx = Math.hypot(dxPx, dyPx);
      const refMm = parseFloat(document.getElementById("calRefMm").value || "10");

      if (refMm > 0 && sensorPx > 5) {
        this.basePxPerMm = sensorPx / refMm;
        localStorage.setItem("cn235_basePxPerMm", this.basePxPerMm.toFixed(4));
      }
    }

    bindEvents() {
      const zoomSlider = document.getElementById("edgeZoomSlider");
      const zoomText = document.getElementById("edgeZoomText");
      zoomSlider.addEventListener("input", () => {
        this.zoom = parseFloat(zoomSlider.value);
        zoomText.textContent = `${this.zoom.toFixed(1)}x`;
        this.video.style.transform = `scale(${this.zoom})`;
      });

      document.getElementById("edgeRivetDash").addEventListener("change", () => this.updateReadouts());

      const btnCal = document.getElementById("btnCalibrateMode");
      const calHint = document.getElementById("calHintText");
      btnCal.addEventListener("click", () => {
        if (!this.calMode) {
          this.calMode = true;
          btnCal.textContent = "Simpan Kalibrasi";
          btnCal.classList.remove("btn-cyan");
          btnCal.classList.add("btn-amber");
          calHint.textContent = "Seret 2 titik CYAN ke ujung penggaris/koin referensi, lalu klik Simpan Kalibrasi.";
        } else {
          this.apply2PointCalibration();
          this.calMode = false;
          btnCal.textContent = "Kalibrasi 2-Titik";
          btnCal.classList.remove("btn-amber");
          btnCal.classList.add("btn-cyan");
          calHint.textContent = `Terkalibrasi: ${this.basePxPerMm.toFixed(2)} px/mm (sensor isotropik).`;
        }
      });

      document.getElementById("btnToggleCamEdge").addEventListener("click", () => {
        this.activateCamera();
      });

      document.getElementById("btnEdgeEnableCam").addEventListener("click", () => {
        this.activateCamera();
      });

      document.getElementById("btnFreezeEdge").addEventListener("click", (e) => {
        this.frozen = !this.frozen;
        if (this.frozen && this.video.videoWidth > 0) {
          this.freezeCanvas.width = this.video.videoWidth;
          this.freezeCanvas.height = this.video.videoHeight;
          this.freezeCanvas.getContext("2d").drawImage(this.video, 0, 0);
          e.target.textContent = "Unfreeze";
        } else {
          this.frozen = false;
          e.target.textContent = "Freeze Frame";
        }
      });

      document.getElementById("btnLogEdge").addEventListener("click", () => {
        const m = this.computeEdgeMetrics();
        const dashSel = document.getElementById("edgeRivetDash");
        const dashLabel = dashSel.options[dashSel.selectedIndex].text.split(" ")[0];
        const status = m.ratioED >= 2.0 ? "PASS" : m.ratioED >= 1.5 ? "CAUTION" : "REJECT";
        const ts = new Date().toLocaleTimeString("id-ID", { hour12: false });
        this.logs.unshift(`[${ts}] Dash ${dashLabel} | e = ${m.edgeMm.toFixed(2)} mm | ${m.ratioED.toFixed(2)}D (${status})`);
        this.renderLogs();
      });

      // Pointer drag handling for rivet target, edge boundary, and calibration handles
      this.canvas.addEventListener("pointerdown", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        if (this.calMode) {
          const c1 = this.normToScreen(this.calP1);
          const c2 = this.normToScreen(this.calP2);
          if (Math.hypot(px - c1.x, py - c1.y) < 36) {
            this.draggingTarget = "calP1";
          } else if (Math.hypot(px - c2.x, py - c2.y) < 36) {
            this.draggingTarget = "calP2";
          }
        } else {
          const rPt = this.normToScreen(this.rivetNorm);
          const ePt = this.normToScreen(this.edgeNorm);
          if (Math.hypot(px - rPt.x, py - rPt.y) < 38) {
            this.draggingTarget = "rivet";
          } else if (Math.hypot(px - ePt.x, py - ePt.y) < 38) {
            this.draggingTarget = "edge";
          }
        }

        if (this.draggingTarget) {
          this.canvas.setPointerCapture(e.pointerId);
        }
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.draggingTarget) return;
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const norm = this.screenToNorm(px, py);

        if (this.draggingTarget === "rivet") this.rivetNorm = norm;
        if (this.draggingTarget === "edge") this.edgeNorm = norm;
        if (this.draggingTarget === "calP1") this.calP1 = norm;
        if (this.draggingTarget === "calP2") this.calP2 = norm;
      });

      const endDrag = () => {
        this.draggingTarget = null;
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }

    async activateCamera() {
      const alertBox = document.getElementById("edgeCamAlert");
      const alertText = document.getElementById("edgeCamAlertText");
      try {
        alertBox.classList.add("hidden");
        await window.cameraHub.startAndAttach(this.video, "tab-edge");
      } catch (err) {
        alertText.textContent = err.message;
        alertBox.classList.remove("hidden");
      }
    }

    renderLogs() {
      const list = document.getElementById("edgeLogList");
      if (!this.logs.length) return;
      list.innerHTML = this.logs
        .slice(0, 15)
        .map((item) => `<div class="log-item">${item}</div>`)
        .join("");
    }

    updateReadouts() {
      const m = this.computeEdgeMetrics();
      document.getElementById("edgeMmVal").textContent = `${m.edgeMm.toFixed(2)} mm`;
      document.getElementById("edgeRatioVal").textContent = `${m.ratioED.toFixed(2)} D`;

      const statusBox = document.getElementById("edgeStatusBox");
      const statusVal = document.getElementById("edgeStatusVal");
      statusBox.classList.remove("pass", "warn", "fail");

      if (m.ratioED >= 2.0) {
        statusBox.classList.add("pass");
        statusVal.textContent = "PASS (>=2.0D)";
      } else if (m.ratioED >= 1.5) {
        statusBox.classList.add("warn");
        statusVal.textContent = "WARN (1.5-2D)";
      } else {
        statusBox.classList.add("fail");
        statusVal.textContent = "REJECT (<1.5D)";
      }

      const { nw, nh } = this.getSensorDimensions();
      document.getElementById("edgeResChip").textContent = `Sensor: ${nw}×${nh}`;
      document.getElementById("edgeScaleChip").textContent = `Skala: ${(this.basePxPerMm * this.zoom).toFixed(1)} px/mm`;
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
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      // Draw frozen frame if active
      if (this.frozen && this.freezeCanvas.width > 0) {
        const t = this.getIsotropicTransform();
        ctx.drawImage(this.freezeCanvas, t.offsetX, t.offsetY, t.nw * t.totalScale, t.nh * t.totalScale);
      }

      // Subtle center reference crosshair
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cw / 2, 0);
      ctx.lineTo(cw / 2, ch);
      ctx.moveTo(0, ch / 2);
      ctx.lineTo(cw, ch / 2);
      ctx.stroke();

      if (this.calMode) {
        const p1 = this.normToScreen(this.calP1);
        const p2 = this.normToScreen(this.calP2);

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        [p1, p2].forEach((pt, idx) => {
          ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px monospace";
          ctx.fillText(`REF ${idx + 1}`, pt.x - 16, pt.y - 22);
        });
      } else {
        const rPt = this.normToScreen(this.rivetNorm);
        const ePt = this.normToScreen(this.edgeNorm);
        const t = this.getIsotropicTransform();
        const m = this.computeEdgeMetrics();

        // Isotropic rivet circle radius in screen pixels
        const rivetRadiusScreen = ((m.rivetDiaMm / 2) * this.basePxPerMm) * t.totalScale;

        // Edge tangent line perpendicular to edge-to-rivet vector
        const angle = Math.atan2(rPt.y - ePt.y, rPt.x - ePt.x);
        const perp = angle + Math.PI / 2;

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(ePt.x + Math.cos(perp) * 140, ePt.y + Math.sin(perp) * 140);
        ctx.lineTo(ePt.x - Math.cos(perp) * 140, ePt.y - Math.sin(perp) * 140);
        ctx.stroke();
        ctx.setLineDash([]);

        // Measurement vector e
        const color = m.ratioED >= 2.0 ? "#10b981" : m.ratioED >= 1.5 ? "#f59e0b" : "#ef4444";
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ePt.x, ePt.y);
        ctx.lineTo(rPt.x, rPt.y);
        ctx.stroke();

        // Edge handle
        ctx.fillStyle = "rgba(56, 189, 248, 0.3)";
        ctx.beginPath();
        ctx.arc(ePt.x, ePt.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Rivet physical diameter circle + touch handle
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rPt.x, rPt.y, Math.max(6, rivetRadiusScreen), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
        ctx.beginPath();
        ctx.arc(rPt.x, rPt.y, 18, 0, Math.PI * 2);
        ctx.fill();

        // Label badge near midpoint
        const midX = (rPt.x + ePt.x) / 2;
        const midY = (rPt.y + ePt.y) / 2 - 14;
        ctx.fillStyle = "rgba(11, 17, 26, 0.85)";
        ctx.fillRect(midX - 46, midY - 12, 92, 18);
        ctx.fillStyle = color;
        ctx.font = "bold 11px monospace";
        ctx.fillText(`${m.edgeMm.toFixed(1)}mm (${m.ratioED.toFixed(2)}D)`, midX - 42, midY + 1);
      }

      this.updateReadouts();
    }

    startRenderLoop() {
      const step = () => {
        if (document.getElementById("tab-edge").classList.contains("active")) {
          this.draw();
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  window.edgeInspector = new IsotropicEdgeInspector();
})();
