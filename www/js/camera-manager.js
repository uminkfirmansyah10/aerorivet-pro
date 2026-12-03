/**
 * CameraStreamHub - Singleton Cross-Tab MediaStream Synchronizer & Android Permission Handler
 * Fixes:
 * 1. Android WebView getUserMedia() permission negotiation & progressive constraint fallback.
 * 2. Single hardware MediaStream shared across tabs without camera lockups or black frames.
 */
(function () {
  class CameraStreamHub {
    constructor() {
      this.stream = null;
      this.activeVideoEl = null;
      this.activeTabId = null;
      this.listeners = new Set();
      this.isStarting = false;
      this.lastError = null;

      window.addEventListener("android-camera-permission-granted", () => {
        this.log("Izin kamera native Android diberikan. Memulai ulang stream...");
        if (this.activeVideoEl) {
          this.startAndAttach(this.activeVideoEl, this.activeTabId, true);
        }
      });

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && this.activeVideoEl && this.stream) {
          const track = this.stream.getVideoTracks()[0];
          if (!track || track.readyState !== "live") {
            this.log("Track kamera terputus saat background. Menyambungkan ulang...");
            this.startAndAttach(this.activeVideoEl, this.activeTabId, true);
          } else {
            this.activeVideoEl.srcObject = this.stream;
            this.activeVideoEl.play().catch(() => {});
          }
        }
      });
    }

    onStateChange(fn) {
      this.listeners.add(fn);
    }

    emitState(state, detail = "") {
      this.listeners.forEach((fn) => {
        try {
          fn(state, detail, this);
        } catch (err) {
          console.error(err);
        }
      });
    }

    log(msg) {
      const consoleEl = document.getElementById("diagConsole");
      if (consoleEl) {
        const ts = new Date().toLocaleTimeString("id-ID", { hour12: false });
        consoleEl.textContent += `
[${ts}] ${msg}`;
        consoleEl.scrollTop = consoleEl.scrollHeight;
      }
    }

    async queryPermissionState() {
      if (!navigator.permissions || !navigator.permissions.query) {
        return "unsupported";
      }
      try {
        const res = await navigator.permissions.query({ name: "camera" });
        return res.state;
      } catch (_) {
        return "unknown";
      }
    }

    hasLiveTrack() {
      if (!this.stream) return false;
      const tracks = this.stream.getVideoTracks();
      return tracks.length > 0 && tracks[0].readyState === "live";
    }

    async acquireStream(forceRestart = false) {
      if (!forceRestart && this.hasLiveTrack()) {
        return this.stream;
      }

      if (this.isStarting) {
        return this.stream;
      }

      this.isStarting = true;
      this.lastError = null;

      try {
        if (forceRestart) {
          this.stopStream(false);
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("navigator.mediaDevices.getUserMedia tidak tersedia (pastikan HTTPS / WebView modern).");
        }

        const constraintFallbacks = [
          {
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1920 },
              height: { ideal: 1080 }
            },
            audio: false
          },
          {
            video: {
              facingMode: "environment",
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          },
          {
            video: true,
            audio: false
          }
        ];

        let acquired = null;
        let lastErr = null;

        for (let i = 0; i < constraintFallbacks.length; i++) {
          try {
            this.log(`Mencoba profil kamera #${i + 1}...`);
            acquired = await navigator.mediaDevices.getUserMedia(constraintFallbacks[i]);
            if (acquired) break;
          } catch (err) {
            lastErr = err;
            this.log(`Profil #${i + 1} gagal (${err.name}): ${err.message}`);
          }
        }

        if (!acquired) {
          throw lastErr || new Error("Gagal mengakses perangkat kamera.");
        }

        this.stream = acquired;
        const track = this.stream.getVideoTracks()[0];
        const settings = track.getSettings ? track.getSettings() : {};
        this.log(`Stream aktif: ${track.label || "Camera"} (${settings.width || "?"}x${settings.height || "?"})`);
        this.emitState("live", `${settings.width || "?"}x${settings.height || "?"}`);
        return this.stream;
      } catch (err) {
        this.lastError = err;
        let humanMsg = err.message;
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          humanMsg = "Izin kamera ditolak. Buka Pengaturan Android > Aplikasi > CN235 AeroInspector > Izin > Kamera.";
        } else if (err.name === "NotFoundError") {
          humanMsg = "Sensor kamera tidak ditemukan pada perangkat ini.";
        } else if (err.name === "NotReadableError") {
          humanMsg = "Kamera sedang dipakai aplikasi lain atau terkunci. Tekan Reset Stream.";
        }
        this.log(`ERROR: ${humanMsg}`);
        this.emitState("error", humanMsg);
        throw new Error(humanMsg);
      } finally {
        this.isStarting = false;
      }
    }

    detachAllVideosExcept(keepVideoEl) {
      document.querySelectorAll("video").forEach((vid) => {
        if (vid !== keepVideoEl && vid.srcObject) {
          vid.pause();
          vid.srcObject = null;
        }
      });
    }

    async startAndAttach(videoEl, tabId, forceRestart = false) {
      if (!videoEl) return null;
      this.activeVideoEl = videoEl;
      this.activeTabId = tabId;

      const stream = await this.acquireStream(forceRestart);
      if (!stream) return null;

      this.detachAllVideosExcept(videoEl);

      if (videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }

      await new Promise((resolve) => {
        if (videoEl.readyState >= 1) {
          resolve();
        } else {
          videoEl.onloadedmetadata = () => resolve();
        }
      });

      await videoEl.play().catch((e) => {
        this.log(`Peringatan autoplay video: ${e.message}`);
      });

      this.emitState("synced", tabId);
      return stream;
    }

    stopStream(emit = true) {
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      document.querySelectorAll("video").forEach((vid) => {
        vid.pause();
        vid.srcObject = null;
      });
      if (emit) {
        this.emitState("standby", "Stream dihentikan");
      }
    }

    getDiagnostics() {
      const track = this.hasLiveTrack() ? this.stream.getVideoTracks()[0] : null;
      const settings = track && track.getSettings ? track.getSettings() : {};
      return {
        isSecureContext: window.isSecureContext,
        streamId: this.stream ? this.stream.id : "None",
        resolution: settings.width && settings.height ? `${settings.width} x ${settings.height}` : "-",
        facingMode: settings.facingMode || (track ? track.label : "-"),
        activeTabId: this.activeTabId || "-"
      };
    }
  }

  window.cameraHub = new CameraStreamHub();
})();
