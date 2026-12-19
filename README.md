# SolarForge — Residential Solar System Hookup & Power Simulator

An interactive, mobile-friendly web app for planning and simulating a residential hybrid solar installation (built around the **EG4 FlexBOSS21 + EG4 GridBOSS + EG4 314Ah Indoor WallMount** ecosystem, with support for FlexBOSS18, 18kPV, and Sol-Ark 15K).

## Features
- **Real-World Wiring Schematic:** Visualizes the actual hookup path:
  - `Utility Meter` → `EG4 GridBOSS (200A MID)` → `Main Breaker Panel (200A)` → `House Appliances`
  - `Solar Panels` → `PV Combiner Box` → `Solar Shutoff (DC / RSD)` → `EG4 FlexBOSS21` → `EG4 GridBOSS (90A Port)`
  - `EG4 314Ah WallMount Batteries` ↔ `EG4 FlexBOSS21` (51.2V DC, 2/0 AWG + BMS)
- **Live Controls on the Diagram:** Add/remove solar panels and EG4 314Ah battery packs, toggle the **Solar Shutoff** switch ON/OFF, and click any box for a plain-English hookup explanation.
- **12V–600V PV Voltage Simulator:** Test how operating voltage affects current (Amps), wire voltage drop (%), and watt loss.
- **Main Breaker Panel Loads:** Preloaded with 3× inverter Mini Split A/Cs plus common 120V/240V appliances and custom load support.
- **NEC-Based Wire Voltage Drop Calculator:** Calculates voltage drop and watt loss across PV DC, Battery 51.2V DC, and 240V AC feeder runs.
- **Smartphone-Friendly UI:** Touch-sized controls, swipeable or fit-to-screen schematic toggle, and zero-dependency static HTML/CSS/JS.

## Run Locally
Open `index.html` directly in any browser, or run:
```bash
python -m http.server 8765
```
