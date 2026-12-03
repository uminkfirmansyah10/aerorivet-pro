/**
 * CN235 Aircraft Structural Rivet Length & Piece-Count Spacing Calculator
 * Supports aerospace half-step dash diameters (-2.5, -3.5, -4.5) and 1/16" length increments.
 */
(function () {
  function dashToInch(dash) {
    return dash / 32.0;
  }

  function calculateRivetLength() {
    const t1 = parseFloat(document.getElementById("rvSheet1").value || "0");
    const t2 = parseFloat(document.getElementById("rvSheet2").value || "0");
    const t3 = parseFloat(document.getElementById("rvSheet3").value || "0");
    const dash = parseFloat(document.getElementById("rvDiameterDash").value || "4");
    const headType = document.getElementById("rvHeadType").value;
    const protrusionFactor = parseFloat(document.getElementById("rvProtrusionFactor").value || "1.5");

    const gripMm = t1 + t2 + t3;
    const gripIn = gripMm / 25.4;
    const diaIn = dashToInch(dash);
    const diaMm = diaIn * 25.4;

    const protrusionMm = diaMm * protrusionFactor;
    const idealTotalMm = gripMm + protrusionMm;
    const idealTotalIn = idealTotalMm / 25.4;

    // Aerospace standard rivet length dash is measured in 1/16" increments (rounded up to nearest 1/16" or half-step 0.5/16")
    const exactSixteenths = idealTotalIn * 16.0;
    const recLengthDash = Math.ceil(exactSixteenths);
    const halfStepLengthDash = Math.ceil(exactSixteenths * 2) / 2;
    const recLengthIn = recLengthDash / 16.0;
    const recLengthMm = recLengthIn * 25.4;

    const minShopDiaMm = diaMm * 1.5;
    const minShopHeightMm = diaMm * 0.5;
    const partCode = `${headType}-${dash}-${recLengthDash}`;

    const out = document.getElementById("rvLengthResult");
    out.innerHTML = `
      <div class="res-grid">
        <div class="res-kv ok">
          <span>Kode Part Rekomendasi</span>
          <strong>${partCode}</strong>
        </div>
        <div class="res-kv">
          <span>Total Grip (Material)</span>
          <strong>${gripMm.toFixed(2)} mm (${gripIn.toFixed(3)}")</strong>
        </div>
        <div class="res-kv">
          <span>Panjang Ideal (Grip + ${protrusionFactor}D)</span>
          <strong>${idealTotalMm.toFixed(2)} mm (${idealTotalIn.toFixed(3)}")</strong>
        </div>
        <div class="res-kv">
          <span>Panjang Terpasang (-${recLengthDash} | Half: -${halfStepLengthDash})</span>
          <strong>${recLengthMm.toFixed(2)} mm (${recLengthIn.toFixed(3)}")</strong>
        </div>
        <div class="res-kv">
          <span>Min. Shop-Head Dia (1.5D)</span>
          <strong>${minShopDiaMm.toFixed(2)} mm</strong>
        </div>
        <div class="res-kv">
          <span>Min. Shop-Head Tinggi (0.5D)</span>
          <strong>${minShopHeightMm.toFixed(2)} mm</strong>
        </div>
      </div>
    `;
  }

  function calculateRivetSpacing() {
    const totalLength = parseFloat(document.getElementById("spTotalLength").value || "240");
    const count = Math.max(2, parseInt(document.getElementById("spPieceCount").value || "13", 10));
    const dash = parseFloat(document.getElementById("rvDiameterDash").value || "4");
    const diaMm = dashToInch(dash) * 25.4;

    const edgeMode = document.getElementById("spEdgeMode").value;
    const customEdgeInput = document.getElementById("spCustomEdge");

    let edgeMm = 2.0 * diaMm;
    if (edgeMode === "auto2d") {
      customEdgeInput.disabled = true;
      edgeMm = 2.0 * diaMm;
      customEdgeInput.value = edgeMm.toFixed(2);
    } else if (edgeMode === "auto25d") {
      customEdgeInput.disabled = true;
      edgeMm = 2.5 * diaMm;
      customEdgeInput.value = edgeMm.toFixed(2);
    } else {
      customEdgeInput.disabled = false;
      edgeMm = parseFloat(customEdgeInput.value || "6.5");
    }

    const netSpan = totalLength - 2 * edgeMm;
    const spaces = count - 1;
    const pitchMm = netSpan / spaces;
    const pitchRatio = diaMm > 0 ? pitchMm / diaMm : 0;
    const edgeRatio = diaMm > 0 ? edgeMm / diaMm : 0;

    let pitchStatus = "OPTIMAL (4D-6D)";
    let pitchClass = "ok";
    if (pitchRatio < 3.0) {
      pitchStatus = "TERLALU RAPAT (<3.0D)";
      pitchClass = "bad";
    } else if (pitchRatio > 8.0) {
      pitchStatus = "TERLALU LEBAR (>8.0D)";
      pitchClass = "bad";
    }

    const stations = [];
    for (let i = 0; i < count; i++) {
      stations.push((edgeMm + i * pitchMm).toFixed(1));
    }

    const out = document.getElementById("spPitchResult");
    out.innerHTML = `
      <div class="res-grid">
        <div class="res-kv ${pitchClass}">
          <span>Jarak Pitch Antar Rivet (p)</span>
          <strong>${pitchMm.toFixed(2)} mm (${pitchRatio.toFixed(2)}D)</strong>
        </div>
        <div class="res-kv ${pitchClass}">
          <span>Status Pitch (Min 3D)</span>
          <strong>${pitchStatus}</strong>
        </div>
        <div class="res-kv ${edgeRatio >= 2.0 ? "ok" : "bad"}">
          <span>Edge Distance (e)</span>
          <strong>${edgeMm.toFixed(2)} mm (${edgeRatio.toFixed(2)}D)</strong>
        </div>
        <div class="res-kv">
          <span>Bentang Bersih (${spaces} spasi)</span>
          <strong>${netSpan.toFixed(2)} mm</strong>
        </div>
      </div>
      <div class="station-list">
        <strong>Koordinat Marking (mm dari tepi):</strong> ${stations.join(" → ")}
      </div>
    `;
  }

  function initRivetCalculator() {
    const ids = [
      "rvSheet1",
      "rvSheet2",
      "rvSheet3",
      "rvDiameterDash",
      "rvHeadType",
      "rvProtrusionFactor",
      "spTotalLength",
      "spPieceCount",
      "spEdgeMode",
      "spCustomEdge"
    ];

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", () => {
          calculateRivetLength();
          calculateRivetSpacing();
        });
        el.addEventListener("change", () => {
          calculateRivetLength();
          calculateRivetSpacing();
        });
      }
    });

    calculateRivetLength();
    calculateRivetSpacing();
  }

  window.addEventListener("DOMContentLoaded", initRivetCalculator);
})();
