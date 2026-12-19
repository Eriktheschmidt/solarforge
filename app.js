// ============================================================
// SolarForge — Simple FlexBOSS21 + GridBOSS Hookup & Power Map
// ============================================================

const SPEC = {
  panelWatts: 400,
  panelVmp: 37,
  panelVoc: 45,
  strings: 2,
  invMaxPvW: 21000,
  invMpptMinV: 120,
  invMaxVoc: 600,
  invMaxAcW: 16000,
  invMaxBattA: 250,
  invEff: 0.96,
  battKwh: 16.077, // EG4 314Ah WallMount @ 51.2V
  battAh: 314,
  battV: 51.2,
  battMaxA: 200,
  houseLoadW: 4050, // 3× Mini Splits (3000W) + Lights/Fridge/TV (1050W)
  pvWireLenFt: 80,
  pvWireOhmsPer1000: 1.24 // 10 AWG copper
};

const HOOKUP_INFO = {
  nodeGrid: {
    title: "🗼 Utility Meter → EG4 GridBOSS",
    wire: "2/0 Cu or 4/0 Al · 200A Service",
    desc: "Utility Meter feeds 200A (L1, L2, Neutral) into the top Service Entrance lugs of the EG4 GridBOSS. GridBOSS becomes your main disconnect and neutral-ground bond point."
  },
  nodeGridboss: {
    title: "🔀 EG4 GridBOSS (200A Smart Hub)",
    wire: "200A In · 200A Out · 90A Inv Port",
    desc: "Mounts right after your Utility Meter. It combines Utility power + FlexBOSS21 power and sends 200A out to your house's Main Breaker Panel."
  },
  nodeBreaker: {
    title: "⚡ Main Breaker Panel (200A Subpanel)",
    wire: "2/0 Cu (4-Wire: L1, L2, N, G)",
    desc: "Fed from GridBOSS Backed-Up Loads lugs. Because GridBOSS is now your main disconnect, keep Neutral and Ground separated inside this panel."
  },
  nodeHouse: {
    title: "🏠 House Loads (3× Mini Splits + Base)",
    wire: "3× 20A 240V Breakers + 15A/20A",
    desc: "Each of your 3 Mini Split A/Cs connects to its own 20A 2-pole (240V) breaker in the Main Panel. Lights, fridge, and outlets stay on standard 15A/20A breakers."
  },
  nodeSolar: {
    title: "☀ Solar Panels → PV Combiner → FlexBOSS21",
    wire: "10 AWG PV Wire (Red + / Black −)",
    desc: "Wire panels in series strings (~350–420V DC, stay under 600V max) to the PV Combiner Box (or straight to FlexBOSS21 MPPT 1 & 2), then through Solar Shutoff into FlexBOSS21."
  },
  nodeCombiner: {
    title: "📦 PV Combiner Box (Links Strings Together)",
    wire: "DC Fuses/Breakers + Surge Protector",
    desc: "Combines parallel solar strings with individual string fuses and a DC Surge Protector (SPD). Note: With FlexBOSS21's 3 MPPTs, 2 strings can also land directly on MPPT 1 & MPPT 2."
  },
  nodeShutoff: {
    title: "🛑 Solar Shutoff (DC Disconnect / E-Stop)",
    wire: "NEC 690.12 Rapid Shutdown",
    desc: "Cuts roof solar DC power safely for service or emergencies. Mount the red E-Stop button outside near your meter/GridBOSS. (Tap this box anytime to flip solar ON/OFF!)"
  },
  nodeFlexboss: {
    title: "⚡ EG4 FlexBOSS21 → EG4 GridBOSS",
    wire: "3 AWG / 2 AWG Cu · 90A 2-Pole Breaker",
    desc: "Solar DC and Battery DC plug into the bottom of FlexBOSS21. Its 240V AC output wires up into the GridBOSS 90A Hybrid Inverter Port, plus a comms cable between the two."
  },
  nodeBattery: {
    title: "🔋 EG4 314Ah WallMount → FlexBOSS21",
    wire: "2/0 AWG Pos/Neg + RJ45 BMS Cable",
    desc: "Keep battery breakers OFF while wiring. Bolt Red (+) to (+) and Black (−) to (−), parallel extra packs side-by-side, and plug the RJ45 BMS cable into FlexBOSS21's CAN port."
  }
};

const state = {
  panels: 20,
  batteries: 2,
  sun: 80,
  voltAuto: true,
  manualV: 370,
  shutoffOff: false,
  selectedNode: "nodeSolar"
};

const $ = (id) => document.getElementById(id);

function fmtHours(h) {
  if (!Number.isFinite(h) || h <= 0) return "--";
  if (h > 99) return "99+ hrs";
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function setFlow(id, mode, powerW) {
  const el = $(id);
  el.classList.remove("fwd", "rev");
  if (mode === "fwd") el.classList.add("fwd");
  else if (mode === "rev") el.classList.add("rev");
  const speed = Math.max(0.35, Math.min(2.0, 1.5 - (Math.abs(powerW) / 14000) * 0.9));
  el.style.animationDuration = `${speed.toFixed(2)}s`;
}

function render() {
  // 1. Solar + Voltage + Wire Drop
  const perString = Math.max(1, Math.round(state.panels / SPEC.strings));
  const autoVmp = perString * SPEC.panelVmp;
  const autoVoc = perString * SPEC.panelVoc;
  const pvV = state.voltAuto ? autoVmp : state.manualV;
  const estVoc = state.voltAuto ? autoVoc : state.manualV * 1.18;

  const stcW = state.panels * SPEC.panelWatts;
  const rawSolarW = state.shutoffOff ? 0 : stcW * (state.sun / 100);
  const strAmps = pvV > 0 ? rawSolarW / SPEC.strings / pvV : 0;
  const totalAmps = strAmps * SPEC.strings;

  // PV 10 AWG copper wire drop (80 ft one-way)
  const rTotal = (2 * SPEC.pvWireLenFt * SPEC.pvWireOhmsPer1000) / 1000;
  const vDrop = strAmps * rTotal;
  const dropPct = pvV > 0 ? (vDrop / pvV) * 100 : 0;
  const wireLossW = Math.min(rawSolarW, strAmps * vDrop * SPEC.strings);
  const usableSolarW = Math.min(Math.max(0, rawSolarW - wireLossW), SPEC.invMaxPvW);

  // 2. Power Routing (FlexBOSS21 <-> GridBOSS <-> Grid & House)
  const loadW = SPEC.houseLoadW;
  const loadAmps = loadW / 240;
  const solarAcW = usableSolarW * SPEC.invEff;

  const totalBattKwh = state.batteries * SPEC.battKwh;
  const maxBattA = Math.min(SPEC.invMaxBattA, state.batteries * SPEC.battMaxA);
  const maxBattW = maxBattA * SPEC.battV;

  let battW = 0; // + charging, - discharging
  let gridW = 0; // + importing, - exporting

  if (solarAcW >= loadW) {
    const surplusDcW = (solarAcW - loadW) / SPEC.invEff;
    battW = Math.min(surplusDcW, maxBattW);
    const exportW = Math.max(0, surplusDcW - battW) * SPEC.invEff;
    if (exportW > 20) gridW = -Math.min(exportW, SPEC.invMaxAcW);
  } else {
    const deficitAcW = loadW - solarAcW;
    const maxBattAcW = Math.min(maxBattW * SPEC.invEff, SPEC.invMaxAcW - solarAcW);
    const fromBattAcW = Math.min(deficitAcW, maxBattAcW);
    battW = -(fromBattAcW / SPEC.invEff);
    const stillShortW = deficitAcW - fromBattAcW;
    if (stillShortW > 10) gridW = stillShortW;
  }

  const battA = battW / SPEC.battV;
  const invToGbW = loadW - gridW;
  const dailyKwh = (Math.min(stcW, SPEC.invMaxPvW) / 1000) * 5.0 * 0.85;

  // Charge time (from 20% to 100% = 80% usable) or Runtime (from 60% to 20% = 40% usable)
  let battTimeTxt = "Standby / Float";
  if (battW > 25) {
    const hrs = (totalBattKwh * 0.8) / (battW / 1000);
    battTimeTxt = `20→100% in ${fmtHours(hrs)} · +${battA.toFixed(0)}A`;
  } else if (battW < -25) {
    const hrs = (totalBattKwh * 0.8) / (Math.abs(battW) / 1000);
    battTimeTxt = `Backup: ${fmtHours(hrs)} · ${battA.toFixed(0)}A`;
  }

  // 3. Alerts (only critical ones)
  const alerts = [];
  if (state.shutoffOff) {
    alerts.push({ cls: "alert-warn", text: "🛑 Solar Shutoff is OFF — batteries are carrying the house. Tap Solar Shutoff to turn back ON." });
  } else {
    if (pvV > SPEC.invMaxVoc || (state.voltAuto && autoVoc > SPEC.invMaxVoc)) {
      alerts.push({ cls: "alert-danger", text: `⚠️ PV Voltage (${Math.round(pvV)}V / Voc ${Math.round(estVoc)}V) exceeds FlexBOSS21 600V max!` });
    } else if (pvV < SPEC.invMpptMinV) {
      alerts.push({ cls: "alert-warn", text: `⚡ ${Math.round(pvV)}V is below FlexBOSS21's 120V MPPT minimum — high amps (${totalAmps.toFixed(0)}A) cause ${dropPct.toFixed(1)}% wire drop.` });
    } else if (dropPct > 3) {
      alerts.push({ cls: "alert-warn", text: `⚡ High PV wire drop (${dropPct.toFixed(1)}% · ${wireLossW.toFixed(0)}W lost). Raise voltage or shorten run.` });
    }
  }
  $("alertBanner").innerHTML = alerts.map((a) => `<div class="alert-msg ${a.cls}">${a.text}</div>`).join("");

  // 4. Update SVG Nodes
  const gridKw = gridW / 1000;
  const battKw = battW / 1000;
  const invGbKw = invToGbW / 1000;

  $("svgGridKw").textContent = `${gridKw > 0 ? "+" : ""}${gridKw.toFixed(2)} kW`;
  $("svgGbFlow").textContent = `Inv: ${invGbKw > 0 ? "+" : ""}${invGbKw.toFixed(1)} kW → Panel: ${(loadW / 1000).toFixed(1)} kW`;
  $("svgPanelAmps").textContent = `${loadAmps.toFixed(1)} A`;
  $("svgLoadKw").textContent = `${(loadW / 1000).toFixed(2)} kW`;

  $("svgSolarKw").textContent = `${(usableSolarW / 1000).toFixed(2)} kW`;
  $("svgSolarCount").textContent = `${state.panels} × 400W (${(stcW / 1000).toFixed(1)} kW)`;
  $("svgSolarVolt").textContent = `${Math.round(pvV)}V · ${totalAmps.toFixed(1)}A DC`;

  $("svgShutoffRect").setAttribute("class", `node-bg ${state.shutoffOff ? "node-shutoff-off" : "node-shutoff-on"}`);
  $("svgShutoffBg").setAttribute("fill", state.shutoffOff ? "#dc2626" : "#16a34a");
  $("svgShutoffTxt").textContent = state.shutoffOff ? "OFF" : "ON";

  $("svgInvStatus").textContent = `PV In: ${(usableSolarW / 1000).toFixed(1)} kW · MPPT: ${Math.round(pvV)}V`;

  $("svgBattKw").textContent = `${battKw > 0 ? "+" : ""}${battKw.toFixed(2)} kW`;
  $("svgBattKw").classList.toggle("discharging", battW < -15);
  $("svgBattMeta").textContent = `${state.batteries} × 16.1 kWh (${totalBattKwh.toFixed(1)} kWh)`;
  $("svgBattTime").textContent = battTimeTxt;

  // 5. Update Wire Badges & Animations
  $("badgeGrid").textContent = `${gridKw > 0 ? "+" : ""}${gridKw.toFixed(1)} kW`;
  $("badgeFeeder").textContent = `${(loadW / 1000).toFixed(1)} kW`;
  $("badgeBranch").textContent = `240V · ${loadAmps.toFixed(1)}A`;
  $("badgeInvGb").textContent = `90A Port · ${invGbKw > 0 ? "+" : ""}${invGbKw.toFixed(1)} kW`;
  $("badgeSolar").textContent = state.shutoffOff ? "SHUTOFF" : `${(usableSolarW / 1000).toFixed(1)} kW · ${dropPct.toFixed(1)}%`;
  $("badgeBatt").textContent = `2/0 + BMS · ${battA > 0 ? "+" : ""}${battA.toFixed(0)}A`;

  setFlow("wireGridFlow", gridW > 20 ? "fwd" : gridW < -20 ? "rev" : "off", gridW);
  setFlow("wireFeederFlow", "fwd", loadW);
  setFlow("wireBranchFlow", "fwd", loadW);
  setFlow("wireInvGbFlow", invToGbW > 20 ? "fwd" : invToGbW < -20 ? "rev" : "off", invToGbW);

  const pvFlow = usableSolarW > 20 ? "fwd" : "off";
  setFlow("wireStr1Flow", pvFlow, usableSolarW);
  setFlow("wireStr2Flow", pvFlow, usableSolarW);
  setFlow("wireCombFlow", pvFlow, usableSolarW);
  setFlow("wireSolarFlow", pvFlow, usableSolarW);

  $("wireBattFlow").classList.toggle("discharging", battW < -15);
  setFlow("wireBattFlow", battW > 20 ? "rev" : battW < -20 ? "fwd" : "off", battW);

  // 6. Update 4 Simple Controls
  $("ctrlPanelsVal").textContent = `${state.panels} panels`;
  $("sliderPanels").value = state.panels;
  $("ctrlPanelsSub").textContent = `${(stcW / 1000).toFixed(1)} kW array · ${dailyKwh.toFixed(1)} kWh/day est.`;

  $("ctrlBattVal").textContent = `${state.batteries} pack${state.batteries === 1 ? "" : "s"}`;
  $("sliderBatt").value = state.batteries;
  $("ctrlBattSub").textContent = `${totalBattKwh.toFixed(1)} kWh · ${state.batteries * SPEC.battAh} Ah @ 51.2V`;

  $("ctrlSunVal").textContent = `${state.sun}%`;
  $("sliderSun").value = state.sun;
  document.querySelectorAll(".chip[data-sun]").forEach((c) => {
    c.classList.toggle("active", Number(c.dataset.sun) === state.sun);
  });

  const vClamped = Math.max(12, Math.min(600, Math.round(pvV)));
  $("ctrlVoltVal").textContent = state.voltAuto ? `${vClamped} V (Auto)` : `${vClamped} V`;
  $("sliderVolt").value = vClamped;
  $("btnVoltAuto").classList.toggle("active", state.voltAuto);
  document.querySelectorAll(".chip[data-v]").forEach((c) => {
    c.classList.toggle("active", !state.voltAuto && Number(c.dataset.v) === state.manualV);
  });

  // 7. Update Selected Node Hookup Card
  const info = HOOKUP_INFO[state.selectedNode] || HOOKUP_INFO.nodeSolar;
  $("hookupTitle").textContent = info.title;
  $("hookupWire").textContent = info.wire;
  $("hookupDesc").textContent = info.desc;
  document.querySelectorAll(".node").forEach((n) => {
    n.classList.toggle("active", n.id === state.selectedNode);
  });
}

// ==================== EVENTS ====================
// Tap any box on diagram
document.querySelectorAll(".node").forEach((node) => {
  node.addEventListener("click", () => {
    state.selectedNode = node.id;
    if (node.id === "nodeShutoff") {
      state.shutoffOff = !state.shutoffOff;
    }
    render();
  });
});

// Mobile Fit Screen / Zoom In toggle
$("btnToggleZoom").addEventListener("click", () => {
  const wrap = $("schematicWrap");
  const isFit = wrap.classList.toggle("fit");
  $("btnToggleZoom").textContent = isFit ? "🔍 Zoom In" : "🔍 Fit Screen";
});

// 1. Solar Panels
$("btnPanelMinus").addEventListener("click", () => {
  state.panels = Math.max(2, state.panels - 2);
  render();
});
$("btnPanelPlus").addEventListener("click", () => {
  state.panels = Math.min(52, state.panels + 2);
  render();
});
$("sliderPanels").addEventListener("input", (e) => {
  state.panels = Number(e.target.value);
  render();
});

// 2. Batteries
$("btnBattMinus").addEventListener("click", () => {
  state.batteries = Math.max(1, state.batteries - 1);
  render();
});
$("btnBattPlus").addEventListener("click", () => {
  state.batteries = Math.min(12, state.batteries + 1);
  render();
});
$("sliderBatt").addEventListener("input", (e) => {
  state.batteries = Number(e.target.value);
  render();
});

// 3. Sun Amount
$("sliderSun").addEventListener("input", (e) => {
  state.sun = Number(e.target.value);
  render();
});
document.querySelectorAll(".chip[data-sun]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.sun = Number(btn.dataset.sun);
    render();
  });
});

// 4. PV Voltage (12V - 600V)
$("sliderVolt").addEventListener("input", (e) => {
  state.voltAuto = false;
  state.manualV = Number(e.target.value);
  render();
});
document.querySelectorAll(".chip[data-v]").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.voltAuto = false;
    state.manualV = Number(btn.dataset.v);
    render();
  });
});
$("btnVoltAuto").addEventListener("click", () => {
  state.voltAuto = true;
  render();
});

render();
