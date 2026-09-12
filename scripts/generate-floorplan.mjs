import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const svgPath = resolve(root, "renders/kitchen-measured-floorplan-3000x2200.svg");
const pngPath = resolve(root, "renders/kitchen-measured-floorplan-3000x2200.png");
const W = 3000;
const H = 2200;
const S = 62;
const OX = 145;
const OY = 210;
const X0 = -3.5;
const Z0 = -18.8;
const X = (v) => OX + (v - X0) * S;
const Y = (v) => OY + (v - Z0) * S;
const OVEN_SHIFT_X = -2 / 12;
const WALL_SIDE_FRAME = 2 / 12;
const OVEN_VISIBLE_FACE_SCHEDULE = [66, 24, 6, 24, 32];
const OVEN_VISIBLE_FACE_INCHES = OVEN_VISIBLE_FACE_SCHEDULE.reduce((sum, value) => sum + value, 0);
const OVEN_HIDDEN_CONTINUATION_INCHES = 27;
const OVEN_DOOR_RIGHT_X = 8.45;
const OVEN_VISIBLE_FACE_START_X = OVEN_DOOR_RIGHT_X - OVEN_VISIBLE_FACE_INCHES / 12;
const OVEN_FEATURE_END_X = OVEN_VISIBLE_FACE_START_X + 66 / 12;
const OVEN_CABINET_END_X = OVEN_FEATURE_END_X + 24 / 12;
const OVEN_BRASS_END_X = OVEN_CABINET_END_X + 6 / 12;
const OVEN_DOOR_LEFT_X = OVEN_BRASS_END_X + 24 / 12;
const OVEN_NOMINAL_END_X = OVEN_DOOR_RIGHT_X + OVEN_HIDDEN_CONTINUATION_INCHES / 12;
const OVEN_LEFT_FRAME_OUTER_X = OVEN_VISIBLE_FACE_START_X - WALL_SIDE_FRAME;
const OVEN_RIGHT_FRAME_OUTER_X = OVEN_DOOR_RIGHT_X + WALL_SIDE_FRAME;
const OVEN_PHYSICAL_OCCLUSION_INCHES = (OVEN_NOMINAL_END_X - OVEN_RIGHT_FRAME_OUTER_X) * 12;
const COOK_FRONT_X = 8.45;
const COOK_CABINET_DEPTH_INCHES = 28;
const COOK_BACK_X = COOK_FRONT_X + COOK_CABINET_DEPTH_INCHES / 12;
const COOK_HOOD_BACK_X = COOK_BACK_X - 0.05;
const COOK_HOOD_FRONT_X = COOK_HOOD_BACK_X - 21 / 12;
const OVERALL_BACK_Z = -10.025;
const OVEN_DEPTH_INCHES = 28;
const COOK_MODULE_SCHEDULE = [32, 45, 60, 45, 32];
const COOK_MODULE_RUN_INCHES = COOK_MODULE_SCHEDULE.reduce((sum, value) => sum + value, 0);
const COOK_WALL_WITH_INNER_FRAME_INCHES = WALL_SIDE_FRAME * 12 + COOK_MODULE_RUN_INCHES;
const COOK_FULL_FRAME_INCHES = COOK_WALL_WITH_INNER_FRAME_INCHES + WALL_SIDE_FRAME * 12;
const stationZ = (inches) => OVERALL_BACK_Z + inches / 12;
const OVEN_FACE_Z = stationZ(OVEN_DEPTH_INCHES);
const INNER_FRAME_END_Z = stationZ(30);
const LEFT_TALL_END_Z = stationZ(62);
const LEFT_WINDOW_END_Z = stationZ(107);
const COOKTOP_START_Z = stationZ(113);
const SINK_CENTER_Z = stationZ(135);
const HOOD_CENTER_Z = stationZ(137);
const COOKTOP_END_Z = stationZ(161);
const HOOD_END_Z = stationZ(167);
const RIGHT_WINDOW_END_Z = stationZ(212);
const MODULE_END_Z = stationZ(244);
const OUTER_FRAME_END_Z = stationZ(246);
const ox = (v) => v + OVEN_SHIFT_X;
const n = (v) => Number(v.toFixed(2));
const e = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const c = {
  ink: "#332e2c", muted: "#766e68", paper: "#f4f0e8", floor: "#ebe5da",
  pantryFloor: "#e4e7e1", wall: "#c8c0b5", walnut: "#777276", dark: "#4f4b53",
  brass: "#9d7444", steel: "#70767b", glass: "#bfd3d3", stone: "#ded4c5",
  arch: "#4f4640", cab: "#696571", appliance: "#a17343", island: "#674f62",
  clear: "#39757a", pantry: "#667863", white: "#fffdf9",
};
const a = [];
const add = (v) => a.push(v);
const wrect = (x1, z1, x2, z2, attrs = "") => add(`<rect x="${n(Math.min(X(x1), X(x2)))}" y="${n(Math.min(Y(z1), Y(z2)))}" width="${n(Math.abs(X(x2) - X(x1)))}" height="${n(Math.abs(Y(z2) - Y(z1)))}" ${attrs}/>`);
const wline = (x1, z1, x2, z2, attrs = "") => add(`<line x1="${n(X(x1))}" y1="${n(Y(z1))}" x2="${n(X(x2))}" y2="${n(Y(z2))}" ${attrs}/>`);
function text(x, y, value, { size = 20, weight = 650, fill = c.ink, anchor = "middle", rotate = 0, spacing = 0 } = {}) {
  const transform = rotate ? ` transform="rotate(${rotate} ${n(x)} ${n(y)})"` : "";
  add(`<text x="${n(x)}" y="${n(y)}"${transform} text-anchor="${anchor}" dominant-baseline="middle" font-family="Inter,Arial,sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="${fill}">${e(value)}</text>`);
}
function multiline(x, y, lines, { size = 20, line = 31, weight = 650, fill = c.ink } = {}) {
  add(`<text x="${n(x)}" y="${n(y)}" text-anchor="start" font-family="Inter,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">`);
  lines.forEach((value, index) => add(`<tspan x="${n(x)}" dy="${index ? line : 0}">${e(value)}</tspan>`));
  add("</text>");
}
function pill(x, y, value, { size = 16, width, height = size + 14, fill = c.ink, bg = c.white, stroke = "none", rotate = 0 } = {}) {
  const w = width ?? Math.max(48, value.length * size * 0.56 + 24);
  if (rotate) {
    const transform = rotate === -90 ? `matrix(0 -1 1 0 ${n(x)} ${n(y)})` : `translate(${n(x)} ${n(y)}) rotate(${rotate})`;
    add(`<g transform="${transform}"><rect x="${n(-w / 2)}" y="${n(-height / 2)}" width="${n(w)}" height="${n(height)}" rx="${n(height / 2)}" fill="${bg}" fill-opacity=".97" stroke="${stroke}" stroke-width="1.4"/><text x="0" y="0.5" text-anchor="middle" dominant-baseline="middle" font-family="Inter,Arial,sans-serif" font-size="${size}" font-weight="800" fill="${fill}">${e(value)}</text></g>`);
    return;
  }
  add(`<g><rect x="${n(x - w / 2)}" y="${n(y - height / 2)}" width="${n(w)}" height="${n(height)}" rx="${n(height / 2)}" fill="${bg}" fill-opacity=".97" stroke="${stroke}" stroke-width="1.4"/>`);
  text(x, y + 0.5, value, { size, weight: 800, fill });
  add("</g>");
}
function dv(xw, z1, z2, label, { color = c.arch, size = 15, width = 2, offset = 0 } = {}) {
  const x = X(xw), y1 = Y(z1), y2 = Y(z2), tick = 10;
  add(`<line x1="${n(x)}" y1="${n(y1)}" x2="${n(x)}" y2="${n(y2)}" stroke="${color}" stroke-width="${width}"/>`);
  for (const y of [y1, y2]) add(`<line x1="${n(x - tick)}" y1="${n(y)}" x2="${n(x + tick)}" y2="${n(y)}" stroke="${color}" stroke-width="${width}"/>`);
  pill(x + offset, (y1 + y2) / 2, label, { size, fill: color, rotate: -90 });
}
function dh(zw, x1, x2, label, { color = c.arch, size = 15, width = 2, offset = 0 } = {}) {
  const y = Y(zw), xx1 = X(x1), xx2 = X(x2), tick = 10;
  add(`<line x1="${n(xx1)}" y1="${n(y)}" x2="${n(xx2)}" y2="${n(y)}" stroke="${color}" stroke-width="${width}"/>`);
  for (const x of [xx1, xx2]) add(`<line x1="${n(x)}" y1="${n(y - tick)}" x2="${n(x)}" y2="${n(y + tick)}" stroke="${color}" stroke-width="${width}"/>`);
  pill((xx1 + xx2) / 2, y + offset, label, { size, fill: color });
}
function leader(x1, y1, x2, y2, label, { color = c.ink, size = 15, anchor = "start" } = {}) {
  add(`<path d="M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="${n(x1)}" cy="${n(y1)}" r="4" fill="${color}"/>`);
  text(x2 + (anchor === "start" ? 10 : -10), y2, label, { size, weight: 800, fill: color, anchor });
}
function row(x, y, label, value, { width = 610, color = c.appliance, alt = false } = {}) {
  if (alt) add(`<rect x="${x}" y="${y - 20}" width="${width}" height="40" rx="8" fill="#eee9e1"/>`);
  text(x + 8, y, label, { size: 16, anchor: "start", weight: 650 });
  text(x + width - 8, y, value, { size: 17, anchor: "end", weight: 820, fill: color });
  add(`<line x1="${x + 8}" y1="${y + 20}" x2="${x + width - 8}" y2="${y + 20}" stroke="#d6cec4"/>`);
}

add(`<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
add(`<defs>
  <pattern id="wl" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${c.walnut}"/><path d="M3 0V18M10 0V18M15 0V18" stroke="#969095" opacity=".35"/></pattern>
  <pattern id="wd" width="15" height="15" patternUnits="userSpaceOnUse"><rect width="15" height="15" fill="${c.dark}"/><path d="M2 0V15M7 0V15M12 0V15" stroke="#77707a" stroke-width="1.2" opacity=".5"/></pattern>
  <pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#cbc4bc"/><line y2="12" stroke="#8f8780" stroke-width="3"/></pattern>
  <pattern id="stone" width="70" height="45" patternUnits="userSpaceOnUse"><rect width="70" height="45" fill="${c.stone}"/><path d="M-5 38C18 15 38 43 74 8M4 5C27 28 52-3 72 30" fill="none" stroke="#b59e8e" stroke-width="2" opacity=".45"/></pattern>
  <linearGradient id="brass"><stop stop-color="#6f4b28"/><stop offset=".3" stop-color="#b88a52"/><stop offset=".58" stop-color="#8e6337"/><stop offset=".82" stop-color="#c39a61"/><stop offset="1" stop-color="#6d4a2b"/></linearGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dy="6" stdDeviation="7" flood-opacity=".16"/></filter>
</defs>`);
add(`<rect width="${W}" height="${H}" fill="${c.paper}"/><rect x="34" y="34" width="${W - 68}" height="${H - 68}" rx="28" fill="none" stroke="#d4cbc0" stroke-width="3"/>`);
text(118, 82, "NICHE KITCHEN", { size: 22, weight: 820, anchor: "start", fill: c.muted, spacing: 4 });
text(118, 132, "COMPREHENSIVE MEASURED PLAN", { size: 37, weight: 760, anchor: "start" });
text(118, 176, "All dimensions in inches · overhead plan · August 2026", { size: 18, anchor: "start", fill: c.muted });

// Floor and walls.
wrect(ox(OVEN_LEFT_FRAME_OUTER_X) - 0.2, OVERALL_BACK_Z, COOK_BACK_X + 0.25, OUTER_FRAME_END_Z + 0.225, `rx="10" fill="${c.floor}" stroke="#d5cdc1" stroke-width="2"`);
wrect(ox(3.45), -18.07, ox(11.03), OVERALL_BACK_Z, `rx="10" fill="${c.pantryFloor}" stroke="#c8d0c5" stroke-width="2"`);
wrect(COOK_BACK_X + 0.09, -18.18, COOK_BACK_X + 0.31, OUTER_FRAME_END_Z, `fill="${c.wall}" stroke="${c.arch}" stroke-width="2"`);
wrect(ox(3.34), -18.18, ox(3.52), OVERALL_BACK_Z, `fill="${c.wall}" stroke="${c.arch}" stroke-width="2"`);
wrect(ox(3.34), -18.18, COOK_BACK_X + 0.31, -18.02, `fill="${c.wall}" stroke="${c.arch}" stroke-width="2"`);

// Pantry.
wrect(ox(3.45), -18.07, ox(7.45), -16.82, `rx="5" fill="url(#wl)" stroke="${c.pantry}" stroke-width="3" filter="url(#shadow)"`);
text((X(ox(3.45))+X(ox(7.45)))/2, (Y(-18.07)+Y(-16.82))/2, "48 × 15″ RETURN", { size: 14, weight: 820, fill: c.white });
wrect(ox(8.45), -18.07, ox(10.7), -10.07, `rx="5" fill="url(#wl)" stroke="${c.pantry}" stroke-width="3" filter="url(#shadow)"`);
for (const z of [-16.07,-14.07,-12.07]) wline(ox(8.45),z,ox(10.7),z,`stroke="#4b484d" stroke-width="2"`);
for (const [z,lbl] of [[-17.07,"24 OPEN"],[-15.07,"24 SINK"],[-13.07,"24 FREEZER"],[-11.07,"24 OPEN"]]) pill((X(ox(8.45))+X(ox(10.7)))/2,Y(z),lbl,{size:13,height:26,bg:"#f8f5ef",fill:c.pantry});
wrect(ox(8.9),-15.695,ox(10.05),-14.445,`rx="12" fill="${c.steel}" stroke="#353b3f" stroke-width="3"`);
wrect(ox(9.03),-15.57,ox(9.92),-14.57,`rx="9" fill="#303b42" stroke="#b4bdc1" stroke-width="2"`);
pill(X(ox(9.47)),Y(-15.07),"15″",{size:14,width:45,height:26,fill:c.white,bg:c.steel});
wrect(ox(10.58),-16.07,ox(10.74),-14.07,`fill="${c.glass}" stroke="${c.clear}" stroke-width="3"`);
leader(X(ox(10.66)),Y(-15.07),X(ox(11.16)),Y(-15.75),"24 × 36″ WINDOW",{color:c.pantry,size:15});

// Oven and pocket wall.
const oven = [
  [OVEN_VISIBLE_FACE_START_X,OVEN_FEATURE_END_X,"66″ FEATURE","url(#stone)"],
  [OVEN_FEATURE_END_X,OVEN_CABINET_END_X,"24″ CAB","url(#wl)"],
  [OVEN_CABINET_END_X,OVEN_BRASS_END_X,"6″","url(#brass)"],
  [OVEN_BRASS_END_X,OVEN_DOOR_LEFT_X,"24″ OVEN",c.steel],
  [OVEN_DOOR_LEFT_X,OVEN_DOOR_RIGHT_X,"32″ POCKET","#e8e4dc"],
  [OVEN_DOOR_RIGHT_X,OVEN_NOMINAL_END_X,"27″ HIDDEN","url(#hatch)"],
];
for (const [x1,x2,lbl,fill] of oven) {
  wrect(ox(x1),OVERALL_BACK_Z,ox(x2),OVEN_FACE_Z,`fill="${fill}" stroke="${c.arch}" stroke-width="2.5"`);
  if (lbl.includes("POCKET")) wrect(ox(x1+.08),OVERALL_BACK_Z+.095,ox(x2-.08),OVEN_FACE_Z-.095,`fill="${c.paper}" stroke="${c.brass}" stroke-width="2" stroke-dasharray="9 7"`);
  pill((X(ox(x1))+X(ox(x2)))/2,(Y(OVERALL_BACK_Z)+Y(OVEN_FACE_Z))/2,lbl,{size:lbl==="6″"?11:13,height:25,width:lbl==="6″"?32:undefined,fill:lbl.includes("OVEN")?c.steel:c.arch});
}
wrect(ox(OVEN_LEFT_FRAME_OUTER_X),OVERALL_BACK_Z,ox(OVEN_VISIBLE_FACE_START_X),OVEN_FACE_Z,'fill="url(#wl)" stroke="#332e2c" stroke-width="2"');
wrect(ox(OVEN_DOOR_RIGHT_X),OVERALL_BACK_Z,ox(OVEN_RIGHT_FRAME_OUTER_X),OVEN_FACE_Z,'fill="url(#wl)" stroke="#332e2c" stroke-width="2"');
wline(ox(7.15),OVEN_FACE_Z-.055,ox(9.82),OVEN_FACE_Z-.055,`stroke="${c.dark}" stroke-width="10" stroke-linecap="round"`);
text(X(ox(7.1167)),Y((OVERALL_BACK_Z+OVEN_FACE_Z)/2-.46),"OPEN POCKET TUNNEL",{size:13,weight:820,fill:c.appliance,spacing:1});

// Cook wall — fixed 48-inch working clearance with exact 28-inch cabinet/window depth.
wrect(COOK_FRONT_X,INNER_FRAME_END_Z,COOK_BACK_X,LEFT_TALL_END_Z,`rx="5" fill="url(#wl)" stroke="${c.cab}" stroke-width="3" filter="url(#shadow)"`);
wrect(COOK_FRONT_X,LEFT_TALL_END_Z,COOK_BACK_X,RIGHT_WINDOW_END_Z,`rx="5" fill="url(#stone)" stroke="${c.cab}" stroke-width="3" filter="url(#shadow)"`);
wrect(COOK_FRONT_X,RIGHT_WINDOW_END_Z,COOK_BACK_X,MODULE_END_Z,`rx="5" fill="url(#wl)" stroke="${c.cab}" stroke-width="3" filter="url(#shadow)"`);
wrect(COOK_FRONT_X,OVEN_FACE_Z,COOK_BACK_X,INNER_FRAME_END_Z,'fill="url(#wl)" stroke="#332e2c" stroke-width="2"');
wrect(COOK_FRONT_X,MODULE_END_Z,COOK_BACK_X,OUTER_FRAME_END_Z,'fill="url(#wl)" stroke="#332e2c" stroke-width="2"');
text((X(COOK_FRONT_X)+X(COOK_BACK_X))/2,(Y(INNER_FRAME_END_Z)+Y(LEFT_TALL_END_Z))/2,"32″ FRIDGE",{size:16,weight:820,fill:c.white,rotate:-90});
text((X(COOK_FRONT_X)+X(COOK_BACK_X))/2,(Y(RIGHT_WINDOW_END_Z)+Y(MODULE_END_Z))/2,"32″ MATCH",{size:16,weight:820,fill:c.white,rotate:-90});
wrect(COOK_BACK_X-.19,LEFT_TALL_END_Z,COOK_BACK_X+.04,LEFT_WINDOW_END_Z,`fill="${c.glass}" stroke="${c.clear}" stroke-width="3"`);
wrect(COOK_BACK_X-.19,HOOD_END_Z,COOK_BACK_X+.04,RIGHT_WINDOW_END_Z,`fill="${c.glass}" stroke="${c.clear}" stroke-width="3"`);
text(X(COOK_BACK_X-.35),(Y(LEFT_TALL_END_Z)+Y(LEFT_WINDOW_END_Z))/2,"45″ WINDOW",{size:13,weight:820,fill:c.clear,rotate:-90});
text(X(COOK_BACK_X-.35),(Y(HOOD_END_Z)+Y(RIGHT_WINDOW_END_Z))/2,"45″ WINDOW",{size:13,weight:820,fill:c.clear,rotate:-90});
wrect(COOK_HOOD_FRONT_X,LEFT_WINDOW_END_Z,COOK_HOOD_BACK_X,HOOD_END_Z,`rx="7" fill="url(#brass)" fill-opacity=".86" stroke="${c.appliance}" stroke-width="3" stroke-dasharray="12 7"`);
wrect(COOK_FRONT_X,COOKTOP_START_Z,COOK_BACK_X,COOKTOP_END_Z,`rx="8" fill="#22282b" stroke="#8a9294" stroke-width="3"`);
pill((X(COOK_FRONT_X)+X(COOK_BACK_X))/2,Y(HOOD_CENTER_Z)-20,"48″ COOKTOP",{size:13,width:126,height:26});
pill((X(COOK_HOOD_FRONT_X)+X(COOK_HOOD_BACK_X))/2,Y(HOOD_CENTER_Z)+21,"60″ HOOD",{size:13,width:105,height:26,bg:"#f7ead8",fill:c.appliance});
dh(OUTER_FRAME_END_Z+.55,COOK_FRONT_X,COOK_BACK_X,"28″ CAB / WINDOW DEPTH",{color:c.cab,size:13,width:2});

// Island stone, core and corner treatment.
wrect(-.55,-3.525,4.45,7.3083333,`rx="14" fill="url(#stone)" stroke="${c.island}" stroke-width="4" filter="url(#shadow)"`);
wrect(.7,-3.525,4.45,6.0583333,`fill="url(#wd)" stroke="${c.island}" stroke-width="3"`);
add(`<polygon points="${n(X(-.55))},${n(Y(-3.525))} ${n(X(.7))},${n(Y(-3.525))} ${n(X(.7))},${n(Y(-2.275))}" fill="url(#wd)" stroke="${c.island}" stroke-width="3"/>`);
add(`<polygon points="${n(X(4.45))},${n(Y(7.3083333))} ${n(X(4.45))},${n(Y(6.0583333))} ${n(X(3.2))},${n(Y(6.0583333))}" fill="url(#wd)" stroke="${c.island}" stroke-width="3"/>`);
for (const p of [[-.55,-3.525,.7,-2.275],[.7,6.0583333,-.55,7.3083333],[3.2,6.0583333,4.45,7.3083333]]) wline(...p,`stroke="#3f3943" stroke-width="13" stroke-linecap="square"`);
add(`<polygon points="${n(X(-.55))},${n(Y(7.3083333))} ${n(X(.7))},${n(Y(6.0583333))} ${n(X(3.2))},${n(Y(6.0583333))} ${n(X(4.45))},${n(Y(7.3083333))}" fill="${c.paper}" fill-opacity=".75" stroke="${c.island}" stroke-width="2" stroke-dasharray="9 7"/>`);
text(X(1.92),Y(6.69),"OPEN SEATING",{size:13,weight:840,fill:c.island,spacing:1});
for (const station of [96,120,150,174]) wline(.7,-10.025+station/12,4.45,-10.025+station/12,`stroke="#2f2a31" stroke-width="2.3"`);
for (const [aa,bb,lbl] of [[78,96,"18 BB"],[96,120,"24 DW"],[120,150,"30 SINK"],[150,174,"24 TRASH"],[174,193,"19 BB"]]) text(X(4.07),Y(-10.025+(aa+bb)/24),lbl,{size:12,weight:820,fill:c.white,rotate:-90});
wrect(2.59,-.025,4.15,2.475,`rx="14" fill="${c.steel}" stroke="#343a3d" stroke-width="3"`);
wrect(2.73,.12,4.01,2.33,`rx="10" fill="#2f3b41" stroke="#b6c0c3" stroke-width="2"`);
text(X(3.37),Y(1.225),"30″",{size:16,weight:850,fill:c.white});
text(X(1.75),Y(3.95),"130 × 60″ STONE",{size:18,weight:850,fill:c.island,spacing:1});
text(X(2.55),Y(-1.15),"115 × 45″ CORE",{size:15,weight:820,fill:c.white,rotate:-90});

// Alignment and distinct clearances.
wline(-1.05,SINK_CENTER_Z,5.02,SINK_CENTER_Z,'stroke="#674f62" stroke-width="2.3" stroke-dasharray="14 9"');
pill((X(1.1)+X(4.4))/2,Y(SINK_CENTER_Z)-34,"ISLAND SINK CENTER · STATION 135″",{size:13,width:290,height:29,bg:"#f2eaf0",fill:c.island});
wline(5.05,HOOD_CENTER_Z,11.1,HOOD_CENTER_Z,'stroke="#a17343" stroke-width="2.3" stroke-dasharray="14 9"');
pill((X(6.0)+X(9.9))/2,Y(HOOD_CENTER_Z)+34,"HOOD · COOKTOP CENTER · STATION 137″",{size:13,width:324,height:29,bg:"#f7ead8",fill:c.appliance});
dv(5.22,SINK_CENTER_Z,HOOD_CENTER_Z,"2″ OFFSET",{color:c.appliance,size:11,width:2,offset:0});
wrect(.15,OVEN_FACE_Z,4.3,stationZ(78),`rx="12" fill="${c.clear}" fill-opacity=".08" stroke="${c.clear}" stroke-width="2" stroke-dasharray="12 8"`);
dv(1.95,OVEN_FACE_Z,stationZ(78),"50″ OVEN AISLE",{color:c.clear,size:17,width:3});
wrect(4.45,-.3,8.45,2.75,`rx="12" fill="${c.clear}" fill-opacity=".075" stroke="${c.clear}" stroke-width="2" stroke-dasharray="12 8"`);
dh(HOOD_CENTER_Z,4.45,8.45,"48″ COOK CLEAR",{color:c.clear,size:17,width:3,offset:31});
text((X(4.45)+X(8.45))/2,Y(.38),"WORKING EDGE → COOK-WALL FRONT",{size:12,weight:820,fill:c.clear,spacing:.7});

// Right-side cook-wall chains.
for (const [z1,z2,label] of [[LEFT_TALL_END_Z,LEFT_WINDOW_END_Z,"45″ WINDOW"],[LEFT_WINDOW_END_Z,HOOD_END_Z,"60″ HOOD"],[HOOD_END_Z,RIGHT_WINDOW_END_Z,"45″ WINDOW"]]) dv(11.35,z1,z2,label,{color:c.appliance,size:14});
for (const [z1,z2,label] of [[INNER_FRAME_END_Z,LEFT_TALL_END_Z,"32″ FRIDGE"],[LEFT_TALL_END_Z,RIGHT_WINDOW_END_Z,"150″ COUNTER NICHE"],[RIGHT_WINDOW_END_Z,MODULE_END_Z,"32″ MATCH TOWER"]]) dv(12.05,z1,z2,label,{color:c.cab,size:15});
dv(12.65,OVERALL_BACK_Z,OVEN_FACE_Z,"28″ OVEN DEPTH",{color:c.arch,size:14});
dv(12.65,OVEN_FACE_Z,INNER_FRAME_END_Z,"2″ CORNER FRAME",{color:c.arch,size:11});
dv(13.05,INNER_FRAME_END_Z,MODULE_END_Z,"214″ COOK MODULE RUN",{color:c.arch,size:15});
dv(13.45,OVEN_FACE_Z,MODULE_END_Z,"216″ WALL + INNER FRAME",{color:c.arch,size:14,width:3});
dv(13.85,OVEN_FACE_Z,OUTER_FRAME_END_Z,"218″ FULL FRAME",{color:c.arch,size:15,width:3});
dv(14.25,OVERALL_BACK_Z,MODULE_END_Z,"244″ REAR → MODULE",{color:c.arch,size:15,width:3});
dv(14.65,OVERALL_BACK_Z,OUTER_FRAME_END_Z,"246″ REAR → OUTER",{color:c.arch,size:15,width:3});

// Oven facade chains.
for (const [x1,x2,lbl] of [
  [OVEN_VISIBLE_FACE_START_X,OVEN_FEATURE_END_X,"66″ FEATURE"],
  [OVEN_FEATURE_END_X,OVEN_CABINET_END_X,"24″ CABINET"],
  [OVEN_CABINET_END_X,OVEN_BRASS_END_X,"6″"],
  [OVEN_BRASS_END_X,OVEN_DOOR_LEFT_X,"24″ OVEN"],
  [OVEN_DOOR_LEFT_X,OVEN_DOOR_RIGHT_X,"32″ POCKET"],
  [OVEN_DOOR_RIGHT_X,OVEN_NOMINAL_END_X,"27″ HIDDEN"],
]) dh(OVEN_FACE_Z+.58,ox(x1),ox(x2),lbl,{color:lbl.includes("OVEN")||lbl==="6″"?c.appliance:c.cab,size:lbl==="6″"?10:12});
dh(OVEN_FACE_Z+1.04,ox(OVEN_VISIBLE_FACE_START_X),ox(OVEN_DOOR_LEFT_X),"120″ TO DOOR LEFT",{color:c.cab,size:14,width:2});
dh(OVEN_FACE_Z+1.04,ox(OVEN_RIGHT_FRAME_OUTER_X),ox(OVEN_NOMINAL_END_X),"25″ PHYSICAL OCCLUSION",{color:c.arch,size:11,width:2});
dh(OVEN_FACE_Z+1.5,ox(OVEN_VISIBLE_FACE_START_X),ox(OVEN_DOOR_RIGHT_X),"152″ VISIBLE FACE",{color:c.appliance,size:15,width:3});
dh(OVEN_FACE_Z+1.96,ox(OVEN_LEFT_FRAME_OUTER_X),ox(OVEN_RIGHT_FRAME_OUTER_X),"156″ VISIBLE FRAMED ENVELOPE",{color:c.arch,size:14,width:3});
dh(OVEN_FACE_Z+2.42,ox(OVEN_VISIBLE_FACE_START_X),ox(OVEN_NOMINAL_END_X),"179″ FACE + HIDDEN",{color:c.arch,size:15,width:3});

// Island dimensioning.
dv(-1.62,-3.525,7.3083333,"130″ ISLAND",{color:c.island,size:17,width:3});
dv(-1.02,-2.275,6.0583333,"100″ STRAIGHT FLUTED FACE",{color:c.island,size:13});
dh(7.78,-.55,4.45,"60″ STONE",{color:c.island,size:16,width:3});
dh(-4.12,-.55,.7,"15″ OVERHANG",{color:c.island,size:13});
dh(-4.12,.7,4.45,"45″ CORE",{color:c.island,size:14});
dv(4.88,-3.525,6.0583333,"115″ CABINET CORE",{color:c.island,size:14});
dv(5.42,7.3083333,MODULE_END_Z,"36″ TO MODULE END",{color:c.clear,size:13});
dv(5.84,7.3083333,OUTER_FRAME_END_Z,"38″ TO OUTER FRAME",{color:c.clear,size:13});
dv(2.1,6.0583333,7.3083333,"15″ END OVERHANG",{color:c.island,size:12});
dh(6.37,.7,3.2,"30″ END FACE",{color:c.island,size:12});
leader(X(-.55),Y(-3.525),X(-1.05),Y(-4.72),"3 × 15″ MITERS · 21¼″ FACE · 1¼″ THK",{color:c.island,size:14});

// Pantry dimensions.
dv(ox(2.15),-18.07,-10.07,"96″ PANTRY RUN",{color:c.pantry,size:15,width:3});
for (const q of [[-18.07,-16.07,"24″ OPEN"],[-16.07,-14.07,"24″ SINK"],[-14.07,-12.07,"24″ FREEZER"],[-12.07,-10.07,"24″ OPEN"]]) dv(ox(2.78),...q,{color:c.pantry,size:12});
dh(-12.65,ox(3.45),ox(8.45),"60″ CLEAR AISLE",{color:c.pantry,size:15,width:3});
dh(-12.65,ox(8.45),ox(10.7),"27″ CABINET",{color:c.pantry,size:13});
dh(-18.52,ox(3.45),ox(7.45),"48″ RETURN",{color:c.pantry,size:14});
dv(ox(7.78),-18.07,-16.82,"15″ DEEP",{color:c.pantry,size:12});
dh(-7.92,ox(OVEN_DOOR_LEFT_X),ox(OVEN_DOOR_RIGHT_X),"32″ CLEAR POCKET",{color:c.appliance,size:14});

// Scale bar.
const sx=185, sy=2095;
add(`<line x1="${sx}" y1="${sy}" x2="${sx+S*4}" y2="${sy}" stroke="${c.ink}" stroke-width="5"/>`);
for(let i=0;i<=4;i++) add(`<line x1="${sx+S*i}" y1="${sy-10}" x2="${sx+S*i}" y2="${sy+10}" stroke="${c.ink}" stroke-width="3"/>`);
for(const [xx,lbl] of [[sx,"0"],[sx+S*2,"2′"],[sx+S*4,"4′"]]) text(xx,sy-25,lbl,{size:13});
text(sx+S*2,sy+30,"GRAPHIC SCALE",{size:12,weight:820,fill:c.muted,spacing:1});

// Register panel.
const px0=1370, py0=118, pw=1490, ph=1964;
add(`<rect x="${px0}" y="${py0}" width="${pw}" height="${ph}" rx="30" fill="#ebe6de" stroke="#d1c7bc" stroke-width="3"/>`);
text(px0+65,py0+70,"DIMENSION REGISTER",{size:23,weight:820,anchor:"start",fill:c.muted,spacing:3});
text(px0+65,py0+126,"THE REQUESTED LAYOUT, RESOLVED",{size:34,weight:760,anchor:"start"});
const cy=py0+180, cw=325, gap=18;
for(const [i,[value,label,color]] of [
  ["152 / 156″","OVEN FACE / FRAME",c.appliance],
  ["216 / 218″","COOK WALL / FRAME",c.arch],
  ["130 × 60″","ISLAND TOP",c.island],
  ["50 / 48″","OVEN / COOK CLEAR",c.clear],
].entries()){
  const xx=px0+65+i*(cw+gap); add(`<rect x="${xx}" y="${cy}" width="${cw}" height="130" rx="20" fill="#faf7f1" stroke="${color}" stroke-width="3"/>`);
  text(xx+cw/2,cy+46,value,{size:30,weight:850,fill:color}); text(xx+cw/2,cy+92,label,{size:14,weight:820,spacing:1.5});
}
const ny=cy+164;
add(`<rect x="${px0+65}" y="${ny}" width="${pw-130}" height="118" rx="18" fill="#e1ece9" stroke="${c.clear}" stroke-width="2.5"/>`);
multiline(px0+96,ny+39,["OVEN AISLE is 50″ from finished face to island; COOK CLEAR remains 48″.","Oven wall: 152″ visible face · 156″ framed · 179″ including hidden continuation."],{size:19,line:34,weight:720,fill:c.clear});

const lx=px0+65, rx=px0+805, sy0=ny+175;
text(lx,sy0,"COOK / ISLAND STATION SCHEDULE",{size:20,weight:820,anchor:"start",fill:c.arch,spacing:2});
const stations=[["0″","Back of oven-wall cabinetry"],["28″","Finished oven face; inner frame starts"],["30″","Cook modules begin"],["62″","Left 32″ refrigerator ends; counter begins"],["78″","Island left short edge begins"],["107″","Left 45″ window ends; hood begins"],["113″","48″ cooktop begins"],["135″","Island sink centerline"],["137″","Hood + cooktop centerline"],["161″","48″ cooktop ends"],["167″","Hood ends; right 45″ window begins"],["193″","115″ island cabinet core ends"],["208″","130″ island stone ends"],["212″","Counter ends; right 32″ matched tower begins"],["244″","Cook module endpoint"],["246″","Outer fluted frame endpoint"]];
for(const [i,[station,desc]] of stations.entries()){
  const yy=sy0+34+i*32; if(i%2)add(`<rect x="${lx}" y="${yy-14}" width="690" height="28" rx="8" fill="#eee9e1"/>`);
  pill(lx+46,yy,station,{size:11,width:68,height:21,fill:c.clear,bg:"#faf7f1",stroke:"#d3cbc1"}); text(lx+94,yy,desc,{size:13,anchor:"start",weight:650});
}
const ovenY=sy0+555;
text(lx,ovenY,"OVEN-WALL FACE STATIONS",{size:20,weight:820,anchor:"start",fill:c.appliance,spacing:2});
const ovenStations=[
  ["−2″","Left additive frame outer edge"],
  ["0″","152″ visible face starts"],
  ["66″","Feature bay ends"],
  ["90″","24″ walnut cabinet ends"],
  ["96″","6″ brass shelf column ends"],
  ["120″","24″ oven ends; pocket door starts"],
  ["152″","32″ door and visible face end"],
  ["154″","Right frame outer; 156″ framed envelope"],
  ["179″","Hidden continuation ends; 25″ physical"],
];
for(const [i,[station,desc]] of ovenStations.entries()){
  const yy=ovenY+34+i*31; if(i%2)add(`<rect x="${lx}" y="${yy-14}" width="690" height="28" rx="8" fill="#eee9e1"/>`);
  pill(lx+46,yy,station,{size:11,width:68,height:21,fill:c.appliance,bg:"#faf7f1",stroke:"#d3cbc1"}); text(lx+94,yy,desc,{size:13,anchor:"start",weight:650});
}

text(rx,sy0,"APPLIANCE & OPENING SCHEDULE",{size:20,weight:820,anchor:"start",fill:c.appliance,spacing:2});
const apps=[["Cooktop","48″ W · CENTERED"],["Patinated-brass hood","60″ W · 21″ D"],["Cook-wall windows","2 × 45″ W · 28″ DEEP"],["Flanking tower modules","2 × 32″ W · 28″ D · MATCHED"],["Cook countertop","150″ RUN · 28.32″ D"],["Cook-wall module run","214″ · 32 / 45 / 60 / 45 / 32"],["Built-in oven","24″ W · STEEL / GLASS"],["Pocket pantry door","32″ CLEAR · 28″ DEEP"],["Island sink","30″ W"],["Pantry prep sink","15″ W"]];
apps.forEach(([l,v],i)=>row(rx,sy0+45+i*46,l,v,{width:590,color:c.appliance,alt:i%2}));
const iy=sy0+500;
text(rx,iy,"ISLAND MODULES",{size:20,weight:820,anchor:"start",fill:c.island,spacing:2});
const isl=[["Stone top","130 × 60 × 2¼″"],["Cabinet core","115 × 45″"],["Working run","18 / 24 / 30 / 24 / 19"],["Straight seating face","100″"],["End seating face","30″"],["Seating overhangs","15″"],["Diagonal wings","3 × 15″ RUN"],["Toe kick","NONE"]];
isl.forEach(([l,v],i)=>row(rx,iy+43+i*43,l,v,{width:590,color:c.island,alt:i%2}));
const vy=iy+390;
text(rx,vy,"VERTICAL DATUMS",{size:19,weight:820,anchor:"start",fill:c.arch,spacing:2});
const verticals=[
  ["Ceiling underside","106″"],
  ["Fluted wall frame","100–106″ · 6 H"],
  ["Cook flanking towers","2 × 32″ W · MIRRORED BREAKS"],
  ["Left refrigerator","84″ H · RIGHT TOWER MATCHES"],
  ["Tower upper cabinets","84–100″ · 16 H · MATCHED"],
  ["Tall-column lower drawers","2 × 15.335″ · MATCH FEATURE ROWS"],
  ["Feature Breccia counter","66 × 28.96″ · TOP 36″"],
  ["Feature base fronts","2 × 2 EQUAL GRID"],
  ["Exact feature opening","36–100″ · 64 H"],
  ["Feature open work zone","36–62″ · 26 H"],
  ["Brass lift-up fronts","62–80″ · LEFT CLOSED · RIGHT 22°"],
  ["Brass cabinet interiors","EMPTY · UNINTERRUPTED · NO SHELF"],
  ["Feature shelf bays","80–90″ / 90–100″ · 10 H EACH"],
  ["Cook counter top","38.20″"],
  ["Cook windows","38.64–100″ · 61.36 H"],
  ["Brass hood","71.34–100″ · 28.66 H"],
  ["Built-in oven","26.50 H · GLASS 14.75 H"],
];
verticals.forEach(([label,value],i)=>{
  const yy=vy+32+i*25;
  if(i%2)add(`<rect x="${rx}" y="${yy-11}" width="590" height="23" rx="7" fill="#eee9e1"/>`);
  text(rx+7,yy,label,{size:12,anchor:"start",weight:650});
  text(rx+583,yy,value,{size:13,anchor:"end",weight:820,fill:c.arch});
  add(`<line x1="${rx+7}" y1="${yy+12}" x2="${rx+583}" y2="${yy+12}" stroke="#d6cec4"/>`);
});
const pany=sy0+875;
text(lx,pany,"PANTRY REGISTER",{size:20,weight:820,anchor:"start",fill:c.pantry,spacing:2});
const pans=[["Cabinet run","96″"],["Base modules","4 × 24″"],["Clear aisle","60″"],["Cabinet depth","27″"],["Return shelving","48 × 15″"],["Pocket opening","32″"],["Pocket tunnel","28″"],["Pantry window","24 × 36″"]];
pans.forEach(([l,v],i)=>row(lx,pany+39+i*40,l,v,{width:690,color:c.pantry,alt:i%2}));

const ly=py0+ph-220;
text(px0+65,ly,"LEGEND",{size:17,weight:820,anchor:"start",fill:c.muted,spacing:2});
for(const [i,[label,color]] of [["ARCHITECTURE",c.arch],["CABINETRY",c.cab],["APPLIANCES",c.appliance],["ISLAND",c.island],["CLEARANCES",c.clear],["PANTRY",c.pantry]].entries()){
 const xx=px0+65+(i%3)*250, yy=ly+40+Math.floor(i/3)*43; add(`<line x1="${xx}" y1="${yy}" x2="${xx+40}" y2="${yy}" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`); text(xx+53,yy,label,{size:13,weight:820,anchor:"start",spacing:.6});
}
add(`<line x1="${px0+65}" y1="${py0+ph-73}" x2="${px0+pw-65}" y2="${py0+ph-73}" stroke="#cfc6bb" stroke-width="2"/>`);
text(px0+65,py0+ph-41,"DIMENSIONAL DESIGN STUDY · VERIFY FIELD CONDITIONS BEFORE FABRICATION",{size:14,weight:720,anchor:"start",fill:c.muted,spacing:1});
text(px0+pw-65,py0+ph-41,"SHEET P-01",{size:15,weight:850,anchor:"end",spacing:1.5});
add("</svg>");

await mkdir(dirname(svgPath), { recursive: true });
await writeFile(svgPath, a.join("\n"), "utf8");
const result = spawnSync("convert", ["-background", c.paper, "-density", "144", svgPath, "-resize", `${W}x${H}!`, "-strip", pngPath], { cwd: root, encoding: "utf8" });
if (result.status !== 0) { process.stderr.write(result.stderr || "PNG conversion failed\n"); process.exit(result.status ?? 1); }
process.stdout.write(`Generated ${svgPath}\nGenerated ${pngPath}\n`);
