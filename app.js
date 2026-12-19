// ============================================================
// SolarForge — Visual Solar Hookup & Power Simulator
// ============================================================

const INVERTERS = {
  flexboss21: {
    name: "EG4 FlexBOSS21",
    supportsGridboss: true,
    maxPvW: 21000,
    mpptMinV: 120,
    mpptMaxV: 440,
    maxVoc: 600,
    mppts: 3,
    acWithPvW: 16000,
    acBattOnlyW: 12000,
    maxBattChargeA: 250,
    maxBattDischargeA: 250,
    bypassA: 90,
    gridbossBypassA: 200,
    efficiency: 0.96,
    note: "FlexBOSS21 converts solar & battery DC into 240V AC and connects to the EG4 GridBOSS Hybrid Inverter Port via a 90A breaker (3 AWG / 2 AWG copper). GridBOSS handles the 200A service between your utility meter and main breaker panel."
  },
  flexboss18: {
    name: "EG4 FlexBOSS18",
    supportsGridboss: true,
    maxPvW: 18000,
    mpptMinV: 120,
    mpptMaxV: 440,
    maxVoc: 600,
    mppts: 2,
    acWithPvW: 13000,
    acBattOnlyW: 10000,
    maxBattChargeA: 208,
    maxBattDischargeA: 208,
    bypassA: 90,
    gridbossBypassA: 200,
    efficiency: 0.96,
    note: "FlexBOSS18 handles 18 kW usable PV (2 MPPTs) and 13 kW AC with solar (10 kW battery-only). Connects into the GridBOSS 90A Hybrid Inverter Port."
  },
  "18kpv": {
    name: "EG4 18kPV",
    supportsGridboss: false,
    sub: "Built-in 200A Bypass",
    maxPvW: 18000,
    mpptMinV: 120,
    mpptMaxV: 440,
    maxVoc: 600,
    mppts: 3,
    acWithPvW: 12000,
    acBattOnlyW: 12000,
    maxBattChargeA: 250,
    maxBattDischargeA: 250,
    bypassA: 200,
    efficiency: 0.96,
    note: "All-in-one hybrid inverter with built-in 200A grid pass-through—wires directly between the utility meter and your Main Breaker Panel without needing a GridBOSS."
  },
  solark15k: {
    name: "Sol-Ark 15K",
    supportsGridboss: false,
    sub: "Built-in 200A Bypass",
    maxPvW: 15000,
    mpptMinV: 125,
    mpptMaxV: 425,
    maxVoc: 500,
    mppts: 3,
    acWithPvW: 15000,
    acBattOnlyW: 12000,
    maxBattChargeA: 275,
    maxBattDischargeA: 275,
    bypassA: 200,
    efficiency: 0.965,
    note: "Sol-Ark 15K has a built-in 200A pass-through and wires directly between the utility meter and Main Breaker Panel (500V max PV input)."
  }
};

const PANELS = {
  "400": { watts: 400, vmp: 37.0, voc: 45.0, imp: 10.81 },
  "450": { watts: 450, vmp: 41.0, voc: 49.5, imp: 10.98 },
  "550": { watts: 550, vmp: 42.0, voc: 50.0, imp: 13.10 }
};

const BATTERIES = {
  wallmount314: {
    name: "EG4 314Ah Indoor WallMount",
    shortName: "EG4 314Ah WallMount Bank",
    kwh: 16.077,
    ah: 314,
    voltage: 51.2,
    maxChargeA: 200,
    maxDischargeA: 200
  },
  wallmount14: {
    name: "EG4 280Ah Indoor WallMount",
    shortName: "EG4 280Ah WallMount Bank",
    kwh: 14.336,
    ah: 280,
    voltage: 51.2,
    maxChargeA: 200,
    maxDischargeA: 200
  },
  rack5: {
    name: "EG4 Server Rack 5.12 kWh",
    shortName: "EG4 Server Rack Bank",
    kwh: 5.12,
    ah: 100,
    voltage: 51.2,
    maxChargeA: 50,
    maxDischargeA: 100
  }
};

const GUIDE_STEPS = [
  {
    step: 1,
    kicker: "STEP 1 OF 6 · UTILITY SERVICE",
    title: "Utility Meter → EG4 GridBOSS",
    from: "Utility Meter (200A Output Lugs)",
    to: "EG4 GridBOSS — Top Grid / Service Entrance Lugs",
    wire: "2/0 AWG Copper (or 4/0 AWG Aluminum)",
    breaker: "200A Main Service Disconnect (inside GridBOSS)",
    nodes: ["nodeGrid", "nodeGridboss"],
    bullets: [
      "The EG4 GridBOSS installs right after your Utility Meter and becomes your new 200A service entrance disconnect.",
      "Run L1, L2, and Neutral from the Utility Meter into the top Grid / Service lugs of the GridBOSS.",
      "Bond your Grounding Electrode Conductor (ground rods) and neutral-to-ground bond inside GridBOSS (since it is the first means of disconnect)."
    ],
    safety: "⚠️ Have your utility pull the meter (or hire a licensed electrician) before touching live 200A service entrance wires."
  },
  {
    step: 2,
    kicker: "STEP 2 OF 6 · HOUSE FEEDER",
    title: "EG4 GridBOSS → Main Breaker Panel",
    from: "EG4 GridBOSS — Backed-Up Loads Lugs (200A)",
    to: "200A Main Breaker Panel — Main Lugs / Main Breaker",
    wire: "2/0 AWG Copper (or 4/0 AWG Aluminum) — 4-Wire (L1, L2, N, G)",
    breaker: "200A Feeder (Backed-Up Whole Home)",
    nodes: ["nodeGridboss", "nodeBreakerPanel"],
    bullets: [
      "Connect L1, L2, Neutral, and Equipment Ground from GridBOSS Backed-Up Loads lugs to your house's 200A Main Breaker Panel.",
      "Important: Because GridBOSS is now the service disconnect, your Main Breaker Panel becomes a subpanel — keep Neutral and Ground SEPARATED inside the Main Panel.",
      "This lets GridBOSS seamlessly keep your entire breaker panel powered during a grid outage."
    ],
    safety: "⚠️ Remove the green bonding screw in the Main Breaker Panel so neutral and ground are only bonded at one point (inside GridBOSS)."
  },
  {
    step: 3,
    kicker: "STEP 3 OF 6 · HOUSE CIRCUITS",
    title: "Main Breaker Panel → House Appliances",
    from: "200A Main Breaker Panel — Branch Circuit Breakers",
    to: "3× Mini Split A/Cs, Lights, Fridge, Dryer, Oven",
    wire: "12 AWG (20A) · 10 AWG (30A) · 6 AWG (50A)",
    breaker: "3× 20A 240V (Mini Splits) + 15A–50A House Breakers",
    nodes: ["nodeBreakerPanel", "nodeLoads"],
    bullets: [
      "Each of your 3 Mini Split A/Cs gets its own dedicated 20A 2-pole (240V) breaker and an outdoor AC disconnect whip.",
      "Standard lights, outlets, and fridge stay on their normal 15A/20A 120V breakers inside the Main Breaker Panel.",
      "Optional later: Very heavy loads (like an EV charger or dryer) can be moved to GridBOSS Smart Load ports so they auto-shed during an outage."
    ],
    safety: "💡 Tip: Switch to ⚡ Simulator mode anytime to test turning on all 3 Mini Splits + Dryer + Oven off-grid."
  },
  {
    step: 4,
    kicker: "STEP 4 OF 6 · BATTERY STORAGE",
    title: "EG4 314Ah Batteries → EG4 FlexBOSS21",
    from: "EG4 314Ah WallMount Batteries (51.2V + / − & BMS Port)",
    to: "EG4 FlexBOSS21 — Bottom Battery + / − Terminals & CAN Port",
    wire: "2/0 AWG Pos/Neg Battery Cables + RJ45 BMS Comms Cable",
    breaker: "Built-in 200A DC Breaker on each WallMount Battery",
    nodes: ["nodeBattery", "nodeInverter"],
    bullets: [
      "Keep all battery breakers OFF while bolting down cables.",
      "Connect Red (+) to (+) and Black (−) to (−) using the 2/0 AWG cables. If installing 2+ WallMount batteries, parallel them side-by-side with the included bus/parallel kit.",
      "Plug the RJ45 BMS communication cable from the master battery into the FlexBOSS21 Battery CAN port so the inverter reads exact State of Charge (%)."
    ],
    safety: "⚠️ Always connect Batteries BEFORE turning on Solar PV! Double-check polarity (+ to +, − to −) with a multimeter before closing the battery breaker."
  },
  {
    step: 5,
    kicker: "STEP 5 OF 6 · INVERTER TO HUB",
    title: "EG4 FlexBOSS21 → EG4 GridBOSS",
    from: "EG4 FlexBOSS21 — AC Grid / Load Output Terminals",
    to: "EG4 GridBOSS — Hybrid Inverter Port (90A Breaker)",
    wire: "3 AWG or 2 AWG Copper (L1, L2, Neutral, Ground)",
    breaker: "90A 2-Pole Breaker (Hybrid Inverter Port in GridBOSS)",
    nodes: ["nodeInverter", "nodeGridboss"],
    bullets: [
      "This single 240V AC conduit link is how FlexBOSS21 sends solar/battery power up into GridBOSS (and how GridBOSS sends utility power down if you ever grid-charge).",
      "Land L1, L2, Neutral, and Ground from the FlexBOSS21 AC terminals into the 90A Hybrid Inverter breaker inside the GridBOSS.",
      "Also run the low-voltage communications cable between FlexBOSS21 and GridBOSS so they coordinate automatic outage transfer."
    ],
    safety: "⚠️ Keep the 90A breaker in GridBOSS OFF until all AC and battery connections are double-checked and torqued to spec."
  },
  {
    step: 6,
    kicker: "STEP 6 OF 6 · SOLAR ARRAY (LAST!)",
    title: "Solar Panels → Combiner → Shutoff → FlexBOSS21",
    from: "Solar Panel Strings (e.g., 2 Strings of 10 Panels)",
    to: "PV Combiner Box → Solar Shutoff → FlexBOSS21 MPPT 1–3",
    wire: "10 AWG PV Wire (Red + / Black −) in Conduit",
    breaker: "DC Fuses/Breakers + DC Surge Protector + Rapid Shutdown E-Stop",
    nodes: ["nodeSolar", "nodeCombiner", "nodeShutoff", "nodeInverter"],
    bullets: [
      "Wire panels in series (Red + of panel 1 to Black − of panel 2) to build each string (~350V–420V DC, well below the 600V max).",
      "Run your strings into the PV Combiner Box (or land 2 separate strings directly onto FlexBOSS21 MPPT 1 and MPPT 2).",
      "Pass through your Solar Shutoff (DC Disconnect) and mount the red Rapid Shutdown (E-Stop) button outside near your meter/GridBOSS so roof power can be killed in 30 seconds."
    ],
    safety: "⚠️ High-voltage DC (350V–500V) is live whenever sunlight hits the panels! Leave the Solar Shutoff OFF until every wire is landed, and verify polarity before plugging into MPPTs."
  }
];

const WIRE_RESISTANCE = {
  cu: {
    "12": 1.98,
    "10": 1.24,
    "8": 0.778,
    "6": 0.491,
    "4": 0.308,
    "2": 0.194,
    "1/0": 0.122,
    "2/0": 0.0967,
    "4/0": 0.0608
  },
  al: {
    "12": 3.25,
    "10": 2.04,
    "8": 1.28,
    "6": 0.808,
    "4": 0.508,
    "2": 0.319,
    "1/0": 0.201,
    "2/0": 0.159,
    "4/0": 0.100
  }
};

function loadSavedDoneSteps() {
  try {
    const raw = localStorage.getItem("solarforge_done_steps");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDoneSteps(arr) {
  try {
    localStorage.setItem("solarforge_done_steps", JSON.stringify(arr));
  } catch {
    // Ignore storage errors in private mode
  }
}

const state = {
  mode: "guide", // "guide" (default calm hookup guide) or "sim" (live power simulator)
  guideStep: 1,
  doneSteps: loadSavedDoneSteps(),

  sunPercent: 80,
  peakSunHours: 5.0,
  solarShutoffActive: false, // false = ON (normal live solar), true = OFF (shutoff tripped)
  gridConnected: true,
  allowGridExport: true,
  allowGridCharge: false,

  inverterId: "flexboss21",
  useGridboss: true,

  panelId: "400",
  panelsPerString: 10,
  stringCount: 2,
  voltageAuto: true,
  manualVoltageV: 370,

  batteryId: "wallmount314",
  batteryCount: 2,
  soc: 60,

  wires: {
    pv: { len: 80, awg: "10", mat: "cu" },
    batt: { len: 6, awg: "2/0", mat: "cu" },
    ac: { len: 40, awg: "2/0", mat: "cu" }
  },

  appliances: [
    { id: "base", name: "Lights, Wi-Fi & Outlets", watts: 500, volts: 120, breakerA: 15, on: true, qty: 1 },
    { id: "fridge", name: "Refrigerator", watts: 200, volts: 120, breakerA: 20, on: true, qty: 1 },
    { id: "office", name: "Home Office / TV", watts: 350, volts: 120, breakerA: 15, on: true, qty: 1 },
    { id: "minisplit", name: "Mini Split A/C (Inverter)", watts: 1000, volts: 240, breakerA: 20, on: true, qty: 3 },
    { id: "water", name: "Heat Pump Water Heater", watts: 1000, volts: 240, breakerA: 30, on: false, qty: 1 },
    { id: "micro", name: "Microwave / Coffee", watts: 1200, volts: 120, breakerA: 20, on: false, qty: 1 },
    { id: "oven", name: "Electric Range / Oven", watts: 3000, volts: 240, breakerA: 50, on: false, qty: 1 },
    { id: "dryer", name: "Electric Clothes Dryer", watts: 5000, volts: 240, breakerA: 30, on: false, qty: 1 },
    { id: "ev", name: "EV Charger (Level 2 · 30A)", watts: 7200, volts: 240, breakerA: 40, on: false, qty: 1 }
  ]
};

const $ = (id) => document.getElementById(id);

function formatHours(hrs) {
  if (!Number.isFinite(hrs) || hrs <= 0) return "--";
  if (hrs > 99) return "99+ hrs";
  const h = Math.floor(hrs);
  const m = Math.round((hrs - h) * 60);
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr${h === 1 ? "" : "s"}`;
  return `${h}h ${m}m`;
}

function calcWireDrop(lengthFt, awg, material, currentA, voltageV) {
  if (currentA <= 0.01 || voltageV <= 0) {
    return { vDrop: 0, pct: 0, wLoss: 0 };
  }
  const rPer1000 = WIRE_RESISTANCE[material]?.[awg] ?? 1.24;
  const totalR = (2 * lengthFt * rPer1000) / 1000;
  const vDrop = currentA * totalR;
  const pct = (vDrop / voltageV) * 100;
  const wLoss = Math.min(currentA * vDrop, currentA * voltageV);
  return { vDrop, pct, wLoss };
}

function getDropClass(pct) {
  if (pct < 2) return "pill-ok";
  if (pct <= 3) return "pill-warn";
  return "pill-bad";
}

// ============================================================
// Core Physics & Real-Time Power Routing
// ============================================================
function computeSystem() {
  const inv = INVERTERS[state.inverterId];
  const panel = PANELS[state.panelId];
  const batt = BATTERIES[state.batteryId];
  const alerts = [];

  // 1. Solar Array & Voltage (12V - 600V)
  const totalPanels = state.panelsPerString * state.stringCount;
  const arrayStcW = totalPanels * panel.watts;
  const autoVmp = state.panelsPerString * panel.vmp;
  const autoVoc = state.panelsPerString * panel.voc;

  const operatingV = state.voltageAuto ? autoVmp : state.manualVoltageV;
  const effectiveVoc = state.voltageAuto ? autoVoc : state.manualVoltageV * 1.18;
  const coldVoc = effectiveVoc * 1.12;
  const sunFactor = state.sunPercent / 100;

  const rawSolarW = state.solarShutoffActive ? 0 : arrayStcW * sunFactor;
  const perStringRawW = rawSolarW / state.stringCount;
  const stringLiveImp = operatingV > 0 ? perStringRawW / operatingV : 0;
  const totalLiveImp = stringLiveImp * state.stringCount;

  if (state.solarShutoffActive) {
    alerts.push({
      level: "warn",
      text: "SOLAR SHUTOFF IS OFF (DISCONNECTED): PV DC power is isolated at the shutoff switch. Click the Solar Shutoff box to turn solar back ON."
    });
  }

  const pvDrop = calcWireDrop(
    state.wires.pv.len,
    state.wires.pv.awg,
    state.wires.pv.mat,
    stringLiveImp,
    operatingV
  );
  const totalPvWireLossW = Math.min(rawSolarW, pvDrop.wLoss * state.stringCount);
  const solarAfterWireW = Math.max(0, rawSolarW - totalPvWireLossW);

  let mpptStatus = "OK";
  if (operatingV > inv.maxVoc || (state.voltageAuto && autoVoc > inv.maxVoc)) {
    mpptStatus = "OVER MAX";
    alerts.push({
      level: "danger",
      text: `PV Voltage (${operatingV.toFixed(0)}V / Voc ${effectiveVoc.toFixed(0)}V) exceeds ${inv.name}'s ${inv.maxVoc}V DC limit!`
    });
  } else if (operatingV < inv.mpptMinV) {
    mpptStatus = "LOW V";
    alerts.push({
      level: "warn",
      text: `PV Voltage (${operatingV.toFixed(0)}V) is below ${inv.name}'s ${inv.mpptMinV}V MPPT minimum — high current (${totalLiveImp.toFixed(0)}A) causes heavy wire loss (${pvDrop.pct.toFixed(1)}%).`
    });
  } else if (coldVoc > inv.maxVoc) {
    mpptStatus = "COLD WARN";
    alerts.push({
      level: "warn",
      text: `Cold-weather Voc (~${coldVoc.toFixed(0)}V) may exceed ${inv.maxVoc}V in freezing temperatures.`
    });
  }

  const solarUsableW = Math.min(solarAfterWireW, inv.maxPvW);
  const pvClippedW = Math.max(0, solarAfterWireW - inv.maxPvW);
  if (pvClippedW > 50) {
    alerts.push({
      level: "warn",
      text: `Solar array is clipping ${(pvClippedW / 1000).toFixed(2)} kW above ${inv.name}'s ${(inv.maxPvW / 1000).toFixed(0)} kW PV limit.`
    });
  }

  // 2. Main Breaker Panel & Appliances
  let totalLoadW = 0;
  let activeAppCount = 0;
  for (const app of state.appliances) {
    if (app.on && app.qty > 0) {
      totalLoadW += app.watts * app.qty;
      activeAppCount += app.qty;
    }
  }
  const loadAmps240 = totalLoadW / 240;

  // 3. Battery Bank
  const battTotalKwh = batt.kwh * state.batteryCount;
  const battTotalAh = batt.ah * state.batteryCount;
  const battUsableKwh = battTotalKwh * 0.8;
  const effMaxChargeA = Math.min(inv.maxBattChargeA, batt.maxChargeA * state.batteryCount);
  const effMaxDischargeA = Math.min(inv.maxBattDischargeA, batt.maxDischargeA * state.batteryCount);
  const effMaxChargeW = effMaxChargeA * batt.voltage;
  const effMaxDischargeW = effMaxDischargeA * batt.voltage;

  // 4. Power Routing
  const invMaxAcOutW = solarUsableW > 200 ? inv.acWithPvW : inv.acBattOnlyW;
  const gridbossActive = inv.supportsGridboss && state.useGridboss;
  const effectiveBypassA = gridbossActive ? inv.gridbossBypassA : inv.bypassA;
  const maxBypassW = effectiveBypassA * 240;
  const solarAcAvailW = solarUsableW * inv.efficiency;

  let battPowerW = 0; // + charging, - discharging
  let gridPowerW = 0; // + importing from utility, - exporting to utility
  let overloaded = false;

  if (solarAcAvailW >= totalLoadW) {
    const surplusDcW = (solarAcAvailW - totalLoadW) / inv.efficiency;
    if (state.soc < 100) {
      battPowerW = Math.min(surplusDcW, effMaxChargeW);
    }
    const remainingDcW = Math.max(0, surplusDcW - battPowerW);
    const remainingAcW = remainingDcW * inv.efficiency;
    if (state.gridConnected && state.allowGridExport && remainingAcW > 10) {
      gridPowerW = -Math.min(remainingAcW, inv.acWithPvW);
    }
  } else {
    const deficitAcW = totalLoadW - solarAcAvailW;
    const minReserveSoc = state.gridConnected ? 20 : 10;
    const canDischarge = state.soc > minReserveSoc;

    if (canDischarge) {
      const maxAcFromBattW = Math.max(0, invMaxAcOutW - solarAcAvailW);
      const maxBattAcW = Math.min(effMaxDischargeW * inv.efficiency, maxAcFromBattW);
      const actualBattAcW = Math.min(deficitAcW, maxBattAcW);
      battPowerW = -(actualBattAcW / inv.efficiency);

      const stillShortAcW = deficitAcW - actualBattAcW;
      if (stillShortAcW > 5) {
        if (state.gridConnected) {
          gridPowerW = stillShortAcW;
        } else {
          overloaded = true;
        }
      }
    } else {
      if (state.gridConnected) {
        gridPowerW = deficitAcW;
      } else {
        overloaded = true;
      }
    }

    if (state.gridConnected && state.allowGridCharge && state.soc < 100 && battPowerW >= 0) {
      const gridChargeW = Math.min(effMaxChargeW * 0.5, 6000);
      battPowerW = gridChargeW;
      gridPowerW += gridChargeW / inv.efficiency;
    }
  }

  // AC Power between FlexBOSS21 and GridBOSS (+ = Inverter feeding GridBOSS, - = Grid charging Inverter)
  const invToGbW = totalLoadW - gridPowerW;

  if (!state.gridConnected && totalLoadW > invMaxAcOutW) {
    overloaded = true;
    alerts.push({
      level: "danger",
      text: `OFF-GRID OVERLOAD: Main Panel load (${(totalLoadW / 1000).toFixed(2)} kW) exceeds ${inv.name} output (${(invMaxAcOutW / 1000).toFixed(1)} kW).`
    });
  } else if (overloaded && !state.gridConnected) {
    alerts.push({
      level: "danger",
      text: `BATTERY RESERVE REACHED: Off-grid load cannot be sustained at ${state.soc}% SoC.`
    });
  } else if (state.gridConnected && totalLoadW > maxBypassW) {
    alerts.push({
      level: "danger",
      text: `SERVICE OVERLOAD: Panel load (${loadAmps240.toFixed(0)}A) exceeds ${effectiveBypassA}A pass-through!`
    });
  }

  const battAmps = battPowerW / batt.voltage;

  // 5. Wire Drops
  const battDrop = calcWireDrop(
    state.wires.batt.len,
    state.wires.batt.awg,
    state.wires.batt.mat,
    Math.abs(battAmps),
    batt.voltage
  );
  const acDrop = calcWireDrop(
    state.wires.ac.len,
    state.wires.ac.awg,
    state.wires.ac.mat,
    loadAmps240,
    240
  );

  if (pvDrop.pct > 3) {
    alerts.push({
      level: "warn",
      text: `High PV wire drop (${pvDrop.pct.toFixed(1)}% · ${totalPvWireLossW.toFixed(0)}W lost). Raise voltage or upsize wire.`
    });
  }
  if (battDrop.pct > 3) {
    alerts.push({ level: "warn", text: `High Battery cable drop (${battDrop.pct.toFixed(2)}%). Use thicker AWG or shorter run.` });
  }
  if (acDrop.pct > 3) {
    alerts.push({ level: "warn", text: `High Main Panel feeder drop (${acDrop.pct.toFixed(2)}%). Upsize feeder cable.` });
  }

  // 6. Charge Time & Runtime
  const kwhNeededToFull = battTotalKwh * ((100 - state.soc) / 100);
  const kwhAvailableTo20 = Math.max(0, battTotalKwh * ((state.soc - 20) / 100));

  let timeToFullHrs = null;
  let timeToEmptyHrs = null;
  if (battPowerW > 20) {
    timeToFullHrs = kwhNeededToFull / (battPowerW / 1000);
  } else if (battPowerW < -20) {
    timeToEmptyHrs = kwhAvailableTo20 / (Math.abs(battPowerW) / 1000);
  }

  const dailySolarKwh = (Math.min(arrayStcW, inv.maxPvW) / 1000) * state.peakSunHours * 0.85;
  const backupRuntimeNoSunHrs = totalLoadW > 10 ? kwhAvailableTo20 / (totalLoadW / 1000 / inv.efficiency) : Infinity;

  return {
    inv,
    panel,
    batt,
    alerts,
    totalPanels,
    arrayStcW,
    operatingV,
    effectiveVoc,
    mpptStatus,
    stringLiveImp,
    totalLiveImp,
    rawSolarW,
    solarUsableW,
    totalLoadW,
    loadAmps240,
    activeAppCount,
    invMaxAcOutW,
    gridbossActive,
    effectiveBypassA,
    battTotalKwh,
    battTotalAh,
    battUsableKwh,
    effMaxChargeA,
    battPowerW,
    battAmps,
    gridPowerW,
    invToGbW,
    overloaded,
    pvDrop,
    totalPvWireLossW,
    battDrop,
    acDrop,
    timeToFullHrs,
    timeToEmptyHrs,
    dailySolarKwh,
    backupRuntimeNoSunHrs
  };
}

// ============================================================
// Render UI & Real-World Wiring SVG
// ============================================================
function render() {
  const m = computeSystem();
  const vRounded = Math.round(m.operatingV);
  const battKw = m.battPowerW / 1000;
  const gridKw = m.gridPowerW / 1000;
  const invGbKw = m.invToGbW / 1000;
  const loadCapPct = Math.round((m.totalLoadW / m.invMaxAcOutW) * 100);

  // Topbar
  $("sunPercentLabel").textContent = `${state.sunPercent}%`;
  $("gridStatusText").textContent = state.gridConnected ? "Grid: Online" : "Grid: Off-Grid";

  // 4-Stat KPI Strip
  $("kpiSolarKw").textContent = `${(m.solarUsableW / 1000).toFixed(2)} kW`;
  $("kpiSolarSub").textContent = `${m.totalPanels} panels @ ${vRounded}V`;

  const battDir = m.battPowerW > 15 ? "Charging" : m.battPowerW < -15 ? "Discharging" : "Idle";
  $("kpiBattFlow").textContent = `${battKw > 0 ? "+" : ""}${battKw.toFixed(2)} kW`;
  $("kpiBattSub").textContent = `${Math.abs(m.battAmps).toFixed(0)} A · ${state.soc}% SoC (${battDir})`;

  $("kpiLoadKw").textContent = `${(m.totalLoadW / 1000).toFixed(2)} kW`;
  $("kpiLoadSub").textContent = `${m.loadAmps240.toFixed(1)} A @ 240V · ${loadCapPct}% inv`;

  if (m.battPowerW > 20) {
    $("kpiTimeLabel").textContent = "Est. Charge Time";
    $("kpiTimeVal").textContent = formatHours(m.timeToFullHrs);
  } else if (m.battPowerW < -20) {
    $("kpiTimeLabel").textContent = "Est. Backup Runtime";
    $("kpiTimeVal").textContent = formatHours(m.timeToEmptyHrs);
  } else {
    $("kpiTimeLabel").textContent = "Battery Status";
    $("kpiTimeVal").textContent = state.soc === 100 ? "Full (100%)" : "Standby";
  }
  $("kpiTimeSub").textContent = !state.gridConnected
    ? "Grid: Off-Grid Backup"
    : gridKw > 0.02
      ? `Grid Import: +${gridKw.toFixed(2)} kW`
      : gridKw < -0.02
        ? `Grid Export: ${gridKw.toFixed(2)} kW`
        : "Grid: 0.00 kW (Zero Net)";

  // Alerts
  $("alertsBar").innerHTML = m.alerts
    .map(
      (a) =>
        `<div class="alert-item ${a.level === "danger" ? "alert-danger" : "alert-warn"}">${
          a.level === "danger" ? "⚠️" : "⚡"
        } ${a.text}</div>`
    )
    .join("");

  // ==================== SVG NODES ====================

  // 1. Utility Meter
  $("svgGridKw").textContent = state.gridConnected ? `${gridKw > 0 ? "+" : ""}${gridKw.toFixed(2)} kW` : "OFFLINE";
  $("svgGridBar").setAttribute("fill", state.gridConnected ? "#c084fc" : "#475569");
  $("svgGridMode").textContent = state.gridConnected ? `${m.effectiveBypassA}A Service Connected` : "Grid Outage / Islanded";
  $("svgGridDetail").textContent = !state.gridConnected
    ? "Disconnected at GridBOSS"
    : gridKw > 0.02
      ? `Importing ${((gridKw * 1000) / 240).toFixed(1)} A → GridBOSS`
      : gridKw < -0.02
        ? `Exporting ${((Math.abs(gridKw) * 1000) / 240).toFixed(1)} A ← GridBOSS`
        : "Feeds GridBOSS Service In";

  // 2. EG4 GridBOSS
  const gbNode = $("nodeGridboss");
  gbNode.classList.toggle("node-gridboss-bypassed", !m.gridbossActive);
  $("svgGbTopBar").setAttribute("fill", m.gridbossActive ? "#06b6d4" : "#475569");
  $("svgGbRole").textContent = m.gridbossActive ? "Service Entrance Disconnect & Smart Hub" : `Bypassed (Direct ${m.effectiveBypassA}A)`;
  $("svgGbFromInv").textContent = `Inv: ${invGbKw > 0 ? "+" : ""}${invGbKw.toFixed(1)} kW`;
  $("svgGbLoadPort").textContent = `Panel: ${(m.totalLoadW / 1000).toFixed(1)} kW`;
  $("svgGbStatus").textContent = m.gridbossActive ? "Connects Grid + Inverter → Main Panel" : "Enable GridBOSS in Hub tab for 200A";

  // 3. Main Breaker Panel (200A)
  $("svgPanelAmps").textContent = `${m.loadAmps240.toFixed(1)} A`;
  $("svgPanelAmps").classList.toggle("overloaded", m.overloaded);
  $("svgPanelSub").textContent = `200A Main · ${(m.totalLoadW / 1000).toFixed(2)} kW`;
  $("svgAcDrop").textContent = `Feeder drop: ${m.acDrop.pct.toFixed(2)}% (${state.wires.ac.awg} AWG)`;
  renderBreakerRows();

  // 4. Solar Panels, PV Combiner & Solar Shutoff
  $("svgSolarWatts").textContent = `${(m.solarUsableW / 1000).toFixed(2)} kW`;
  $("svgSolarMeta").textContent = `${m.totalPanels} × ${m.panel.watts}W (${(m.arrayStcW / 1000).toFixed(1)} kW)`;
  $("svgSolarVolt").textContent = `${vRounded}V · ${m.totalLiveImp.toFixed(1)}A`;
  $("svgSolarDrop").textContent = `Drop: ${m.pvDrop.pct.toFixed(1)}% (${m.totalPvWireLossW.toFixed(0)}W)`;
  renderMiniPanels(m.totalPanels);

  $("svgCombinerStrings").textContent = `${state.stringCount} String${state.stringCount === 1 ? "" : "s"}`;
  const shutoffOff = state.solarShutoffActive;
  $("svgShutoffRect").setAttribute("class", `node-bg ${shutoffOff ? "node-shutoff-off" : "node-shutoff-on"}`);
  $("svgShutoffPillBg").setAttribute("fill", shutoffOff ? "#dc2626" : "#16a34a");
  $("svgShutoffState").textContent = shutoffOff ? "OFF" : "ON";

  // 5. EG4 FlexBOSS21
  $("svgInvName").textContent = `⚡ ${m.inv.name}`;
  $("svgInvSub").textContent = `Hybrid Inverter · ${(m.inv.maxPvW / 1000).toFixed(0)}kW PV / ${(m.inv.acWithPvW / 1000).toFixed(0)}kW AC`;
  $("svgInvPvCap").textContent = `PV: ${(m.solarUsableW / 1000).toFixed(1)} / ${(m.inv.maxPvW / 1000).toFixed(0)}kW`;
  $("svgInvMpptVolt").textContent = `MPPT: ${vRounded}V (${m.mpptStatus})`;
  $("svgInvEff").textContent = `DC→AC Inverter · ${m.inv.mppts} MPPTs · ${Math.round(m.inv.efficiency * 100)}% Eff`;

  // 6. House Appliances
  $("svgLoadKw").textContent = `${(m.totalLoadW / 1000).toFixed(2)} kW`;
  $("svgLoadKw").classList.toggle("overloaded", m.overloaded);
  $("svgLoadCount").textContent = `${m.activeAppCount} appliance${m.activeAppCount === 1 ? "" : "s"} running`;
  const barPct = Math.min(100, (m.totalLoadW / m.invMaxAcOutW) * 100);
  $("svgLoadBar").setAttribute("width", Math.max(4, (176 * barPct) / 100));
  $("svgLoadBar").setAttribute("fill", m.overloaded || barPct > 90 ? "#ef4444" : barPct > 70 ? "#f59e0b" : "#22c55e");
  $("svgLoadPct").textContent = `${loadCapPct}% inv`;

  // 7. EG4 314Ah WallMount Batteries
  $("nodeBattery").querySelector(".node-title").textContent = `🔋 ${m.batt.shortName}`;
  $("svgBattKw").textContent = `${battKw > 0 ? "+" : ""}${battKw.toFixed(2)} kW`;
  $("svgBattKw").classList.toggle("discharging", m.battPowerW < -15);
  $("svgBattMeta").textContent = `${state.batteryCount} × ${m.batt.kwh.toFixed(1)} kWh (${m.battTotalKwh.toFixed(1)} kWh)`;
  renderMiniBatteries(state.batteryCount);
  $("svgSocFill").setAttribute("width", Math.max(8, (160 * state.soc) / 100));
  $("svgSocFill").setAttribute("fill", state.soc <= 20 ? "#ef4444" : m.battPowerW < -15 ? "#fb923c" : "#38bdf8");
  $("svgSocText").textContent = `${state.soc}% SoC`;
  $("svgBattTime").textContent =
    m.battPowerW > 20
      ? `Full in ${formatHours(m.timeToFullHrs)}`
      : m.battPowerW < -20
        ? `Empty in ${formatHours(m.timeToEmptyHrs)}`
        : "Standby / Float";

  // ==================== ANIMATED WIRES & BADGES ====================
  // 1. Utility Meter -> GridBOSS (import = forward right, export = reverse left)
  updateFlowLine(
    "wireGridFlow",
    !state.gridConnected ? "off" : m.gridPowerW > 15 ? "forward" : m.gridPowerW < -15 ? "reverse" : "off",
    Math.abs(m.gridPowerW) / 12000
  );
  $("badgeGridFlow").textContent = state.gridConnected ? `${gridKw > 0 ? "+" : ""}${gridKw.toFixed(2)} kW` : "OFF";

  // 2. GridBOSS -> Main Breaker Panel
  const feederEl = $("wireFeederFlow");
  feederEl.classList.toggle("overloaded", m.overloaded);
  updateFlowLine("wireFeederFlow", m.totalLoadW > 10 ? "forward" : "off", m.totalLoadW / 12000);
  $("badgeFeederFlow").textContent = `${(m.totalLoadW / 1000).toFixed(2)} kW`;

  // 3. Main Breaker Panel -> House Appliances
  const branchEl = $("wireBranchFlow");
  branchEl.classList.toggle("overloaded", m.overloaded);
  updateFlowLine("wireBranchFlow", m.totalLoadW > 10 ? "forward" : "off", m.totalLoadW / 12000);
  $("badgeBranchFlow").textContent = `120/240V · ${m.loadAmps240.toFixed(1)}A`;

  // 4. Solar Panels -> Combiner -> Shutoff -> FlexBOSS21
  const solarLiveFlow = m.solarUsableW > 20 ? "forward" : "off";
  const solarIntensity = m.solarUsableW / 15000;
  updateFlowLine("wireStr1Flow", solarLiveFlow, solarIntensity);
  updateFlowLine("wireStr2Flow", state.stringCount >= 2 ? solarLiveFlow : "off", solarIntensity);
  updateFlowLine("wireCombFlow", solarLiveFlow, solarIntensity);
  updateFlowLine("wireSolarFlow", solarLiveFlow, solarIntensity);
  $("wireSolarSpec").textContent = `PV DC · ${state.wires.pv.awg} AWG`;
  $("badgeSolarFlow").textContent = state.solarShutoffActive ? "SHUTOFF" : `${(m.solarUsableW / 1000).toFixed(2)} kW`;

  // 5. FlexBOSS21 -> GridBOSS (upward = feeding GridBOSS, downward = grid charging)
  const invGbEl = $("wireInvGbFlow");
  invGbEl.classList.toggle("reverse-charge", m.invToGbW < -15);
  updateFlowLine(
    "wireInvGbFlow",
    m.invToGbW > 15 ? "forward" : m.invToGbW < -15 ? "reverse" : "off",
    Math.abs(m.invToGbW) / 14000
  );
  $("badgeInvGbFlow").textContent = `90A Port · ${invGbKw > 0 ? "+" : ""}${invGbKw.toFixed(1)} kW`;

  // 6. Batteries -> FlexBOSS21 (path goes up from Batt to FlexBOSS21: discharge = forward up, charge = reverse down)
  const battFlowEl = $("wireBattFlow");
  battFlowEl.classList.toggle("discharging", m.battPowerW < -15);
  updateFlowLine(
    "wireBattFlow",
    m.battPowerW > 15 ? "reverse" : m.battPowerW < -15 ? "forward" : "off",
    Math.abs(m.battPowerW) / 10000
  );
  $("badgeBattFlow").textContent = `${state.wires.batt.awg} + BMS · ${m.battAmps > 0 ? "+" : ""}${m.battAmps.toFixed(0)}A`;

  // ==================== INSPECTOR TABS ====================
  // Solar Tab + 12V-600V Voltage Box
  const vBadge = $("voltageModeBadge");
  if (state.voltageAuto) {
    vBadge.textContent = "Auto";
    vBadge.className = "v-badge v-badge-auto";
  } else {
    vBadge.textContent = "Manual";
    vBadge.className = "v-badge v-badge-manual";
  }
  const clampedV = Math.max(12, Math.min(600, vRounded));
  $("pvVoltageSlider").value = clampedV;
  $("pvVoltageInput").value = clampedV;
  $("btnVoltageAuto").classList.toggle("active", state.voltageAuto);
  document.querySelectorAll(".v-chip[data-v]").forEach((btn) => {
    btn.classList.toggle("active", !state.voltageAuto && Number(btn.dataset.v) === state.manualVoltageV);
  });

  $("peakSunHoursVal").textContent = `${state.peakSunHours.toFixed(1)} hrs`;
  $("specTotalPanels").textContent = `${m.totalPanels} (${(m.arrayStcW / 1000).toFixed(1)} kW)`;
  $("specStringVolt").textContent = `${vRounded}V / ${m.effectiveVoc.toFixed(0)}V`;
  $("specTotalImp").textContent = `${m.totalLiveImp.toFixed(1)} A`;
  $("specDailyKwh").textContent = `${m.dailySolarKwh.toFixed(1)} kWh / day`;

  // Inverter / Hub Tab
  $("gridbossToggleGroup").style.display = m.inv.supportsGridboss ? "flex" : "none";
  $("useGridboss").checked = state.useGridboss;
  $("invSpecPv").textContent = `${(m.inv.maxPvW / 1000).toFixed(0)} kW`;
  $("invSpecVoc").textContent = `${m.inv.mpptMinV}–${m.inv.mpptMaxV}V (${m.inv.maxVoc}V)`;
  $("invSpecAcPv").textContent = `${(m.inv.acWithPvW / 1000).toFixed(0)} kW / ${(m.inv.acBattOnlyW / 1000).toFixed(0)} kW`;
  $("invSpecBattAmp").textContent = `${m.inv.maxBattChargeA} A (${((m.inv.maxBattChargeA * 51.2) / 1000).toFixed(1)} kW)`;
  $("invSpecBypass").textContent = `${m.effectiveBypassA} A${m.gridbossActive ? " (GridBOSS)" : ""}`;
  $("invNotes").textContent = m.inv.note;

  // Battery Tab
  $("socSliderVal").textContent = `${state.soc}%`;
  $("specBattTotalKwh").textContent = `${m.battTotalKwh.toFixed(1)} kWh (${m.battTotalAh} Ah)`;
  $("specBattUsable").textContent = `${m.battUsableKwh.toFixed(1)} kWh`;
  $("specBattEffLimit").textContent = `${m.effMaxChargeA} A (${((m.effMaxChargeA * 51.2) / 1000).toFixed(1)} kW)`;
  $("specBattLive").textContent = `${m.battAmps > 0 ? "+" : ""}${m.battAmps.toFixed(0)} A (${battKw > 0 ? "+" : ""}${battKw.toFixed(2)} kW)`;
  $("specBattRuntime").textContent = Number.isFinite(m.backupRuntimeNoSunHrs) ? formatHours(m.backupRuntimeNoSunHrs) : "No load";

  // Wires Tab
  updateWireUi(
    "pv",
    m.pvDrop,
    `Per string (${m.stringLiveImp.toFixed(1)}A @ ${vRounded}V): ${m.pvDrop.vDrop.toFixed(2)}V drop · ${m.totalPvWireLossW.toFixed(0)}W lost`
  );
  updateWireUi(
    "batt",
    m.battDrop,
    `${m.battDrop.vDrop.toFixed(2)}V drop at ${Math.abs(m.battAmps).toFixed(0)}A · ${m.battDrop.wLoss.toFixed(0)}W lost`
  );
  updateWireUi(
    "ac",
    m.acDrop,
    `${m.acDrop.vDrop.toFixed(2)}V drop at ${m.loadAmps240.toFixed(1)}A · ${m.acDrop.wLoss.toFixed(0)}W lost`
  );

  // Guide mode rendering
  renderGuide();
}

function renderGuide() {
  const stepData = GUIDE_STEPS.find((s) => s.step === state.guideStep) || GUIDE_STEPS[0];
  const isDone = state.doneSteps.includes(stepData.step);

  // Update body mode class & mode buttons
  document.body.classList.toggle("mode-guide", state.mode === "guide");
  document.body.classList.toggle("mode-sim", state.mode === "sim");
  $("btnModeGuide").classList.toggle("active", state.mode === "guide");
  $("btnModeSim").classList.toggle("active", state.mode === "sim");

  if (state.mode === "guide") {
    $("diagramTitle").textContent = "Step-by-Step Wiring Map";
    $("diagramHint").textContent = "Tap any numbered circle (①–⑥) or component to highlight exactly how it connects.";
    $("mobileSwipeHint").textContent = "👆 Swipe diagram left/right · Tap ①–⑥ to follow each hookup step";
  } else {
    $("diagramTitle").textContent = "Live Power Flow Simulator";
    $("diagramHint").textContent = "Use + / − on Solar or Batteries, or tap Solar Shutoff to test live backup routing.";
    $("mobileSwipeHint").textContent = "👆 Swipe diagram left/right · Tap any box to edit · Tap Solar Shutoff to test";
  }

  // Highlight active step's nodes & wire in Guide Mode
  document.querySelectorAll(".node-card").forEach((n) => {
    if (state.mode === "guide") {
      const inStep = stepData.nodes.includes(n.id);
      n.classList.toggle("guide-focus", inStep);
      n.classList.toggle("guide-dimmed", !inStep);
    } else {
      n.classList.remove("guide-focus", "guide-dimmed");
    }
  });

  document.querySelectorAll(".wire-group").forEach((wg) => {
    if (state.mode === "guide") {
      const isActiveWire = Number(wg.dataset.step) === stepData.step;
      wg.classList.toggle("guide-focus", isActiveWire);
      wg.classList.toggle("guide-dimmed", !isActiveWire);
    } else {
      wg.classList.remove("guide-focus", "guide-dimmed");
    }
  });

  document.querySelectorAll(".step-dot").forEach((dot) => {
    const sNum = Number(dot.dataset.step);
    const done = state.doneSteps.includes(sNum);
    dot.classList.toggle("active-step", sNum === stepData.step);
    dot.classList.toggle("done-step", done);
    dot.querySelector(".step-dot-txt").textContent = done ? "✓" : String(sNum);
  });

  document.querySelectorAll(".step-pill").forEach((pill) => {
    const sNum = Number(pill.dataset.step);
    const done = state.doneSteps.includes(sNum);
    pill.classList.toggle("active", sNum === stepData.step);
    pill.classList.toggle("done", done);
    pill.textContent = done ? `✓${sNum}` : String(sNum);
  });

  // Populate Guide Card
  $("guideStepKicker").textContent = stepData.kicker;
  $("guideStepTitle").textContent = stepData.title;
  $("guideFrom").textContent = stepData.from;
  $("guideTo").textContent = stepData.to;
  $("guideWire").textContent = stepData.wire;
  $("guideBreaker").textContent = stepData.breaker;
  $("guideBullets").innerHTML = stepData.bullets.map((b) => `<li>${b}</li>`).join("");
  $("guideSafety").textContent = stepData.safety;
  $("guideStepDoneCheck").checked = isDone;
  $("guideProgressTxt").textContent = `${state.doneSteps.length} / 6 done`;
  $("btnPrevStep").disabled = stepData.step <= 1;
  $("btnNextStep").disabled = stepData.step >= 6;
}

function updateFlowLine(id, mode, intensity) {
  const el = $(id);
  el.classList.remove("active", "active-reverse");
  if (mode === "forward") el.classList.add("active");
  else if (mode === "reverse") el.classList.add("active-reverse");
  const speed = Math.max(0.35, Math.min(2.0, 1.5 - intensity * 0.9));
  el.style.animationDuration = `${speed.toFixed(2)}s`;
}

function updateWireUi(prefix, drop, text) {
  const pill = $(`${prefix}DropPill`);
  pill.textContent = `${drop.pct.toFixed(2)}%`;
  pill.className = `drop-pill ${getDropClass(drop.pct)}`;
  $(`${prefix}WireStats`).textContent = text;
}

function renderMiniPanels(count) {
  const container = $("svgPanelMiniGrid");
  const maxShow = Math.min(count, 12);
  let html = "";
  for (let i = 0; i < maxShow; i++) {
    html += `<rect x="${i * 14}" y="0" width="11" height="10" rx="1.5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="0.8" />`;
  }
  if (count > 12) {
    html += `<text x="172" y="9" fill="#94a3b8" font-size="9.5">+${count - 12}</text>`;
  }
  container.innerHTML = html;
}

function renderMiniBatteries(count) {
  const container = $("svgBattMiniGrid");
  const maxShow = Math.min(count, 8);
  let html = "";
  for (let i = 0; i < maxShow; i++) {
    html += `<rect x="${i * 18}" y="0" width="14" height="14" rx="2" fill="#0c4a6e" stroke="#38bdf8" stroke-width="1" />`;
  }
  if (count > 8) {
    html += `<text x="148" y="11" fill="#94a3b8" font-size="9.5">+${count - 8}</text>`;
  }
  container.innerHTML = html;
}

function renderBreakerRows() {
  const container = $("svgBreakerRows");
  const showApps = state.appliances.slice(0, 10);
  let html = "";
  showApps.forEach((app, i) => {
    const x = i * 17;
    const fill = app.on ? "#f59e0b" : "#1e293b";
    const stroke = app.on ? "#fde68a" : "#334155";
    html += `<rect x="${x}" y="0" width="13" height="14" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1" />`;
  });
  container.innerHTML = html;
}

function renderAppliances() {
  const list = $("applianceList");
  list.innerHTML = state.appliances
    .map((app) => {
      const amps = ((app.watts * app.qty) / app.volts).toFixed(1);
      const brk = app.breakerA ? `${app.breakerA}A brk · ` : "";
      return `
        <div class="appliance-row ${app.on ? "on" : ""}">
          <label class="app-left">
            <input type="checkbox" data-app-toggle="${app.id}" ${app.on ? "checked" : ""} />
            <div>
              <div class="app-name">${app.name}</div>
              <div class="app-meta">${brk}${app.watts.toLocaleString()}W · ${app.volts}V (${amps}A${app.qty > 1 ? ` ×${app.qty}` : ""})</div>
            </div>
          </label>
          <div class="app-qty">
            <button type="button" data-app-qty="${app.id}" data-delta="-1">−</button>
            <span>${app.qty}</span>
            <button type="button" data-app-qty="${app.id}" data-delta="1">+</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function adjustPanels(delta) {
  if (delta > 0) {
    if (state.panelsPerString < 14) state.panelsPerString += 1;
    else if (state.stringCount < 8) state.stringCount += 1;
  } else {
    if (state.panelsPerString > 1) state.panelsPerString -= 1;
    else if (state.stringCount > 1) state.stringCount -= 1;
  }
  $("panelsPerString").value = state.panelsPerString;
  $("stringCount").value = state.stringCount;
  render();
}

function adjustBatteries(delta) {
  state.batteryCount = Math.max(1, Math.min(16, state.batteryCount + delta));
  $("batteryCount").value = state.batteryCount;
  render();
}

function setManualVoltage(v) {
  state.voltageAuto = false;
  state.manualVoltageV = Math.max(12, Math.min(600, Math.round(v)));
  render();
}

function switchTab(tabName, nodeId) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  document.querySelectorAll(".node-card").forEach((n) => {
    const active = nodeId ? n.id === nodeId : n.dataset.tab === tabName;
    n.classList.toggle("active-node", active);
  });
}

function setMode(mode) {
  state.mode = mode === "sim" ? "sim" : "guide";
  render();
}

function setGuideStep(stepNum) {
  state.guideStep = Math.max(1, Math.min(6, stepNum));
  renderGuide();
}

function bindEvents() {
  // Mode Switcher (Guide vs Simulator)
  $("btnModeGuide").addEventListener("click", () => setMode("guide"));
  $("btnModeSim").addEventListener("click", () => setMode("sim"));

  // Guide Step Pills, SVG Step Dots, Prev/Next & Done Checkbox
  document.querySelectorAll(".step-pill, .step-dot").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      setGuideStep(Number(el.dataset.step));
    });
  });

  $("btnPrevStep").addEventListener("click", () => setGuideStep(state.guideStep - 1));
  $("btnNextStep").addEventListener("click", () => setGuideStep(state.guideStep + 1));

  $("guideStepDoneCheck").addEventListener("change", (e) => {
    const s = state.guideStep;
    if (e.target.checked) {
      if (!state.doneSteps.includes(s)) state.doneSteps.push(s);
    } else {
      state.doneSteps = state.doneSteps.filter((x) => x !== s);
    }
    saveDoneSteps(state.doneSteps);
    renderGuide();
  });

  document.querySelectorAll(".tab-btn").forEach((el) => {
    el.addEventListener("click", () => switchTab(el.dataset.tab));
  });

  document.querySelectorAll(".node-card").forEach((el) => {
    el.addEventListener("click", () => {
      if (state.mode === "guide") {
        const s = Number(el.dataset.guideStep);
        if (s) setGuideStep(s);
        return;
      }
      if (el.id === "nodeShutoff") {
        state.solarShutoffActive = !state.solarShutoffActive;
        switchTab("solar", "nodeShutoff");
        render();
        return;
      }
      switchTab(el.dataset.tab, el.id);
    });
  });

  document.querySelectorAll(".wire-badge").forEach((el) => {
    el.addEventListener("click", () => {
      if (el.dataset.tab) switchTab(el.dataset.tab);
    });
  });

  // Mobile Zoom / Fit Screen toggle
  const zoomBtn = $("btnToggleZoom");
  if (zoomBtn) {
    zoomBtn.addEventListener("click", () => {
      const wrap = $("schematicWrap");
      const isFit = wrap.classList.toggle("fit-mobile");
      zoomBtn.textContent = isFit ? "🔍 Zoom In" : "🔍 Fit Screen";
    });
  }

  // On-diagram +/- buttons
  $("svgPanelPlus").addEventListener("click", (e) => {
    e.stopPropagation();
    adjustPanels(1);
  });
  $("svgPanelMinus").addEventListener("click", (e) => {
    e.stopPropagation();
    adjustPanels(-1);
  });
  $("svgBattPlus").addEventListener("click", (e) => {
    e.stopPropagation();
    adjustBatteries(1);
  });
  $("svgBattMinus").addEventListener("click", (e) => {
    e.stopPropagation();
    adjustBatteries(-1);
  });

  // 12V - 600V Voltage Controls
  $("pvVoltageSlider").addEventListener("input", (e) => setManualVoltage(Number(e.target.value)));
  $("pvVoltageInput").addEventListener("input", (e) => {
    const val = Number(e.target.value);
    if (Number.isFinite(val) && val >= 12 && val <= 600) setManualVoltage(val);
  });
  document.querySelectorAll(".v-chip[data-v]").forEach((btn) => {
    btn.addEventListener("click", () => setManualVoltage(Number(btn.dataset.v)));
  });
  $("btnVoltageAuto").addEventListener("click", () => {
    state.voltageAuto = true;
    render();
  });

  // Sun controls
  $("sunSlider").addEventListener("input", (e) => {
    state.sunPercent = Number(e.target.value);
    document.querySelectorAll(".chip-btn").forEach((c) => {
      c.classList.toggle("active", Number(c.dataset.sun) === state.sunPercent);
    });
    render();
  });
  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sunPercent = Number(btn.dataset.sun);
      $("sunSlider").value = state.sunPercent;
      document.querySelectorAll(".chip-btn").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      render();
    });
  });

  $("gridConnectedToggle").addEventListener("change", (e) => {
    state.gridConnected = e.target.checked;
    render();
  });

  // Stepper buttons
  document.querySelectorAll(".step-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $(btn.dataset.target);
      const delta = Number(btn.dataset.delta);
      const next = Math.min(Number(input.max), Math.max(Number(input.min), Number(input.value) + delta));
      input.value = next;
      input.dispatchEvent(new Event("input"));
    });
  });

  // Solar
  $("panelModel").addEventListener("change", (e) => {
    state.panelId = e.target.value;
    render();
  });
  $("panelsPerString").addEventListener("input", (e) => {
    state.panelsPerString = Math.max(1, Math.min(16, Number(e.target.value) || 1));
    render();
  });
  $("stringCount").addEventListener("input", (e) => {
    state.stringCount = Math.max(1, Math.min(8, Number(e.target.value) || 1));
    render();
  });
  $("peakSunHours").addEventListener("input", (e) => {
    state.peakSunHours = Number(e.target.value);
    render();
  });

  // Inverter & GridBOSS
  $("inverterModel").addEventListener("change", (e) => {
    state.inverterId = e.target.value;
    render();
  });
  $("useGridboss").addEventListener("change", (e) => {
    state.useGridboss = e.target.checked;
    render();
  });
  $("allowGridExport").addEventListener("change", (e) => {
    state.allowGridExport = e.target.checked;
    render();
  });
  $("allowGridCharge").addEventListener("change", (e) => {
    state.allowGridCharge = e.target.checked;
    render();
  });

  // Battery
  $("batteryModel").addEventListener("change", (e) => {
    state.batteryId = e.target.value;
    render();
  });
  $("batteryCount").addEventListener("input", (e) => {
    state.batteryCount = Math.max(1, Math.min(16, Number(e.target.value) || 1));
    render();
  });
  $("socSlider").addEventListener("input", (e) => {
    state.soc = Number(e.target.value);
    render();
  });

  // Appliances
  $("applianceList").addEventListener("change", (e) => {
    const id = e.target.dataset.appToggle;
    if (!id) return;
    const app = state.appliances.find((a) => a.id === id);
    if (app) {
      app.on = e.target.checked;
      renderAppliances();
      render();
    }
  });
  $("applianceList").addEventListener("click", (e) => {
    const id = e.target.dataset.appQty;
    if (!id) return;
    const delta = Number(e.target.dataset.delta);
    const app = state.appliances.find((a) => a.id === id);
    if (app) {
      app.qty = Math.max(1, Math.min(10, app.qty + delta));
      app.on = true;
      renderAppliances();
      render();
    }
  });
  $("btnAllLoadsOff").addEventListener("click", () => {
    state.appliances.forEach((a) => (a.on = false));
    renderAppliances();
    render();
  });
  $("customApplianceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("customAppName").value.trim();
    const watts = Number($("customAppWatts").value);
    const volts = Number($("customAppVolts").value);
    if (!name || !watts) return;
    state.appliances.push({
      id: `custom-${Date.now()}`,
      name,
      watts,
      volts,
      breakerA: Math.ceil((watts / volts) * 1.25 / 5) * 5,
      on: true,
      qty: 1
    });
    $("customAppName").value = "";
    $("customAppWatts").value = "";
    renderAppliances();
    render();
  });

  // Wires
  const bindWire = (key, lenId, awgId, matId) => {
    $(lenId).addEventListener("input", (e) => {
      state.wires[key].len = Math.max(1, Number(e.target.value) || 1);
      render();
    });
    $(awgId).addEventListener("change", (e) => {
      state.wires[key].awg = e.target.value;
      render();
    });
    $(matId).addEventListener("change", (e) => {
      state.wires[key].mat = e.target.value;
      render();
    });
  };
  bindWire("pv", "pvWireLen", "pvWireAwg", "pvWireMat");
  bindWire("batt", "battWireLen", "battWireAwg", "battWireMat");
  bindWire("ac", "acWireLen", "acWireAwg", "acWireMat");
}

renderAppliances();
bindEvents();
render();
