/**
 * Main Application Controller - Tab Switching & Cross-Tab Camera Stream Synchronization
 */
(function () {
  function updateCameraStatusUI(state, detail) {
    const pill = document.getElementById("globalCamBadge");
    const label = document.getElementById("globalCamLabel");
    pill.classList.remove("live", "error");

    if (state === "live" || state === "synced") {
      pill.classList.add("live");
      label.textContent = "CAM: LIVE";
    } else if (state === "error") {
      pill.classList.add("error");
      label.textContent = "CAM: ERROR";
    } else {
      label.textContent = "CAM: STANDBY";
    }

    refreshDiagnosticsPanel();
  }

  async function refreshDiagnosticsPanel() {
    if (!window.cameraHub) return;
    const info = window.cameraHub.getDiagnostics();
    const perm = await window.cameraHub.queryPermissionState();

    document.getElementById("diagHttps").textContent = info.isSecureContext ? "YES (HTTPS)" : "NO (HTTP)";
    document.getElementById("diagPermApi").textContent = perm.toUpperCase();
    document.getElementById("diagStreamId").textContent = info.streamId.slice(0, 18);
    document.getElementById("diagResolution").textContent = info.resolution;
    document.getElementById("diagFacing").textContent = info.facingMode;
    document.getElementById("diagBoundTab").textContent = info.activeTabId;
  }

  async function switchTab(targetTabId) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isMatch = btn.dataset.tab === targetTabId;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === targetTabId);
    });

    // Synchronize the single shared MediaStream to whichever camera tab becomes active
    if (window.cameraHub && window.cameraHub.hasLiveTrack()) {
      if (targetTabId === "tab-edge") {
        await window.cameraHub.startAndAttach(document.getElementById("edgeVideo"), "tab-edge");
      } else if (targetTabId === "tab-isoe") {
        const isoeImg = document.getElementById("isoeImageLayer");
        if (isoeImg.classList.contains("hidden")) {
          await window.cameraHub.startAndAttach(document.getElementById("isoeVideo"), "tab-isoe");
        }
      }
    }

    refreshDiagnosticsPanel();
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.cameraHub.onStateChange(updateCameraStatusUI);

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
      });
    });

    document.getElementById("btnDiagRequestCam").addEventListener("click", async () => {
      try {
        await window.cameraHub.startAndAttach(document.getElementById("edgeVideo"), "tab-edge", true);
        refreshDiagnosticsPanel();
      } catch (_) {
        refreshDiagnosticsPanel();
      }
    });

    document.getElementById("btnDiagResetStream").addEventListener("click", () => {
      window.cameraHub.stopStream(true);
      refreshDiagnosticsPanel();
    });

    // Auto-attempt camera initialization on launch
    setTimeout(() => {
      window.edgeInspector.activateCamera();
      refreshDiagnosticsPanel();
    }, 350);
  });
})();
