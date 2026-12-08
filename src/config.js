// 全局尺寸 / 时序常量（单位：米、秒）
// 场景：上海 南京东路 × 河南中路 路口，下方为地铁2号线南京东路站（沿南京路东西向），
// 更深处为沿河南中路南北向穿过的10号线。
export const T = 60; // 全局循环周期，所有动画以此无缝循环
export const mod = (a, n) => ((a % n) + n) % n;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

// 地块边界
export const BX0 = -36, BX1 = 36, BZB = -26;
export const Z_STREET_FRONT = 8;   // 地面层剖切面
export const Z_CONC_FRONT = 11;    // 站厅层剖切面（阶梯式剖面）
export const Z_PLAT_FRONT = 14;    // 站台层剖切面
export const Z_DEEP_FRONT = 16;    // 深层剖切面
export const Y_BOTTOM = -30;

export const SIDEWALK_H = 0.15;
export const ROAD = { z0: -8, z1: 3 };          // 南京东路（东西向）
export const HENAN = { x0: 20, x1: 30 };        // 河南中路（南北向）

// 车道：dir=+1 朝 +x/+z
export const NJ_LANES = [
  { z: -6.625, dir: -1, bus: true },
  { z: -3.875, dir: -1 },
  { z: -1.125, dir: 1 },
  { z: 1.625, dir: 1, bus: true },
];
export const HN_LANES = [
  { x: 21.25, dir: 1 },
  { x: 23.75, dir: 1 },
  { x: 26.25, dir: -1 },
  { x: 28.75, dir: -1 },
];
// 停止线（车头位置）
export const STOP = { east: 16.0, west: 34.0, south: -12.0, north: 8.2 };

// 信号灯周期 30s：东西向绿 0–11，黄 11–14，全红 14–15；南北向绿 15–26，黄 26–29，全红 29–30
export const CYCLE = 30;
export function sigEW(t) { const p = mod(t, CYCLE); return p < 11 ? 'G' : p < 14 ? 'Y' : 'R'; }
export function sigNS(t) { const p = mod(t, CYCLE); return p >= 15 && p < 26 ? 'G' : p >= 26 && p < 29 ? 'Y' : 'R'; }
// 行人灯：过南京路（与南北向同相）15–23 绿，23–26 闪；过河南路（与东西向同相）0–8 绿，8–11 闪
export function pedNJ(t) { const p = mod(t, CYCLE); return p >= 15 && p < 23 ? 'G' : p >= 23 && p < 26 ? 'F' : 'R'; }
export function pedHN(t) { const p = mod(t, CYCLE); return p < 8 ? 'G' : p < 11 ? 'F' : 'R'; }
export function nextWalk(t, which) {
  const start = which === 'NJ' ? 15 : 0;
  const p = mod(t - start, CYCLE);
  if (p < 5.5) return t;
  return t + (CYCLE - p) + 0.3 + Math.random() * 0.8;
}

// 站厅
export const CONC = { x0: -30, x1: 17, z0: -4, z1: 11, y0: -7, y1: -2.4 };
// 2号线站台（岛式）
export const PLAT = {
  x0: -24, x1: 24, z0: -1.6, z1: 14,
  yFloor: -13, yTop: -8.4, yBed: -14.3, yRail: -14.05,
  edgeN: 10.5, edgeF: 2.5, trackN: 12.2, trackF: 0.8,
};
// 10号线（深层，沿 z 向）
export const DEEP = {
  x0: 19, x1: 36, yFloor: -24.6, yTop: -19.5, yBed: -25.9, yRail: -25.65,
  trackW: 21, trackE: 34.5, edgeW: 22.7, edgeE: 32.8,
};
// 楼梯（地面→站厅），沿 -x 下行
export const STAIR = { xTop: -15.7, xBot: -28.3, z0: 5.2, z1: 7.8, yTop: SIDEWALK_H, yBot: -7 };
const TAN30 = Math.tan(Math.PI / 6);
// 出入口自动扶梯（地面→站厅），沿 -x 下行
export const SESC = { xTop: 13, yTop: SIDEWALK_H, yBot: -7, zDown: 5.9, zUp: 7.2 };
SESC.xBot = SESC.xTop - (SESC.yTop - SESC.yBot) / TAN30;
// 站厅→站台自动扶梯，沿 +x 下行
export const PESC = { xTop: -13.5, yTop: -7, yBot: -13, zDown: 5.7, zUp: 7.3 };
PESC.xBot = PESC.xTop + (PESC.yTop - PESC.yBot) / TAN30;
export const ESC_SPEED = 0.75;

export const GATES = { xL: -17, xR: -2.5, lanes: [-2.6, -1.4, -0.2, 1.0, 2.2, 3.4] };

// 列车
export const TRAIN = { cars: 4, carLen: 12, width: 2.9, height: 3.55 };
export const DOORS_UP = [-21, -15, -9, -3, 3, 9, 15, 21]; // 停站时车门 x（2号线）
export const DEEP_STOP_Z = -5;
export const DOORS_DEEP = [-20, -14, -8, -2, 4, 10];

// 列车时序（单列 60s 周期）：u 为相位时间
export const TT = { v0: 14, dec: 1.1, acc: 1.0, tStop: 14, openAt: 15.5, openDur: 1.8, closeAt: 33, depart: 37 };
export function trainCenter(u) {
  // 返回停站点为 0 时沿行驶方向的中心位移
  const { v0, dec, acc, tStop, depart } = TT;
  const tb = v0 / dec;
  if (u < tStop - tb) return -v0 * v0 / (2 * dec) - v0 * (tStop - tb - u);
  if (u < tStop) { const d = tStop - u; return -0.5 * dec * d * d; }
  if (u < depart) return 0;
  const d = u - depart; const tv = v0 / acc;
  if (d < tv) return 0.5 * acc * d * d;
  return 0.5 * v0 * tv + v0 * (d - tv);
}
export function trainSpeed(u) {
  const { v0, dec, acc, tStop, depart } = TT;
  const tb = v0 / dec;
  if (u < tStop - tb) return v0;
  if (u < tStop) return dec * (tStop - u);
  if (u < depart) return 0;
  return Math.min(v0, acc * (u - depart));
}
export function doorOpen(u) {
  const { openAt, openDur, closeAt } = TT;
  if (u < openAt || u > closeAt + openDur) return 0;
  if (u < openAt + openDur) return smooth((u - openAt) / openDur);
  if (u < closeAt) return 1;
  return 1 - smooth((u - closeAt) / openDur);
}
// 各线路相位偏移
export const LINES = {
  up_N: { offset: 0 },    // 2号线 近侧（往浦东国际机场，+x）
  up_F: { offset: 30 },   // 2号线 远侧（往徐泾东，-x）
  dp_W: { offset: 15 },   // 10号线 西侧轨（+z）
  dp_E: { offset: 45 },   // 10号线 东侧轨（-z）
};
