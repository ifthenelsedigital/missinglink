// src/components/AnimatedSplash.tsx
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const TEAL = '#0B7A75';
const TEAL_BRIGHT = '#14B8A6';
const GOLD = '#D4AF37';
const BG = '#FFFFFF';
const VB = 400;

// M vertex hinges: bottom-left -> top-left -> valley -> top-right -> bottom-right
const PTS = [
  { x: 100, y: 300 },
  { x: 100, y: 100 },
  { x: 200, y: 220 },
  { x: 300, y: 100 },
  { x: 300, y: 300 },
];
const SEG = PTS.slice(1).map((p, i) => Math.hypot(p.x - PTS[i].x, p.y - PTS[i].y));
const TOTAL_LEN = SEG.reduce((a, b) => a + b, 0);
const CUM = SEG.reduce<number[]>((acc, l) => [...acc, acc[acc.length - 1] + l], [0]);
const M_PATH = `M ${PTS.map((p) => `${p.x} ${p.y}`).join(' L ')}`;

const DRAW_MS = 5600;
const ZOOM_MS = 1800;
const HOLD_MS = 2000;
const HOLD_END_MS = DRAW_MS + ZOOM_MS + HOLD_MS;
const FADE_MS = 550;
const TOTAL_MS = HOLD_END_MS + FADE_MS;
const CLOSE_SCALE = 3.2;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const easeOutQuart = (x: number) => 1 - Math.pow(1 - x, 4);
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function progressToDistance(drawProgress: number): number {
  const targetCum = clamp(drawProgress) * TOTAL_LEN;
  for (let i = 0; i < SEG.length; i++) {
    if (targetCum <= CUM[i + 1] || i === SEG.length - 1) {
      const u = SEG[i] === 0 ? 0 : (targetCum - CUM[i]) / SEG[i];
      const easedU = 0.4 * u + 0.6 * easeInOutSine(u);
      return CUM[i] + easedU * SEG[i];
    }
  }
  return TOTAL_LEN;
}

function pointAt(dist: number) {
  const d = Math.min(TOTAL_LEN, Math.max(0, dist));
  for (let i = 0; i < SEG.length; i++) {
    if (d <= CUM[i + 1]) {
      const k = SEG[i] === 0 ? 0 : (d - CUM[i]) / SEG[i];
      return { x: lerp(PTS[i].x, PTS[i + 1].x, k), y: lerp(PTS[i].y, PTS[i + 1].y, k) };
    }
  }
  return PTS[PTS.length - 1];
}

export function AnimatedSplash({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const [frame, setFrame] = useState({ t: 0, camX: PTS[0].x, camY: PTS[0].y });

  useEffect(() => {
    let raf = 0;
    let done = false;
    const start = Date.now();
    let lastMs = start;
    let camX = PTS[0].x;
    let camY = PTS[0].y;

    const tick = () => {
      const now = Date.now();
      const elapsed = now - start;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;

      const drawRaw = clamp(elapsed / DRAW_MS);
      const drawnNow = progressToDistance(0.25 * drawRaw + 0.75 * easeInOutSine(drawRaw));
      const target = elapsed < DRAW_MS ? pointAt(drawnNow) : { x: 200, y: 200 };
      const followAlpha = 1 - Math.exp(-dt * 4.2);
      camX = lerp(camX, target.x, followAlpha);
      camY = lerp(camY, target.y, followAlpha);

      setFrame({ t: elapsed, camX, camY });
      if (elapsed >= TOTAL_MS) {
        if (!done) {
          done = true;
          onFinish();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onFinish]);

  const { t, camX, camY } = frame;
  const stage = Math.min(width, height) * 0.62;

  // Cinematic per-segment drawing with gentle vertex deceleration
  const drawRaw = clamp(t / DRAW_MS);
  const drawnLen = progressToDistance(0.25 * drawRaw + 0.75 * easeInOutSine(drawRaw));
  const pen = pointAt(drawnLen);
  const effective = drawnLen + Math.max(0, t - DRAW_MS) * 0.16;

  // Gimbal-smoothed close follow, then slow pull-back to centered full view
  const zoomRaw = clamp((t - DRAW_MS) / ZOOM_MS);
  const zoomPos = easeInOutCubic(zoomRaw);
  const scale = lerp(CLOSE_SCALE, 1, easeOutQuart(zoomRaw));
  const fx = lerp(camX, 200, zoomPos);
  const fy = lerp(camY, 200, zoomPos);
  const dx = ((fx - 200) / VB) * stage;
  const dy = ((fy - 200) / VB) * stage;
  const tx = -scale * dx;
  const ty = -scale * dy;

  // Specular metallic sheen sweep as the full logo settles into hold
  const sheenP = clamp((t - (DRAW_MS + ZOOM_MS - 150)) / 1350);
  const fadeOut = clamp((t - HOLD_END_MS) / FADE_MS);
  const penOpacity = 1 - clamp((t - DRAW_MS) / 320);
  const penPulse = 1 + 0.2 * Math.sin(t / 95);

  const texStep = ((22 / VB) * stage) * scale;
  const texRadius = Math.max(0.75, 0.9 * Math.min(scale, 1.8));

  return (
    <Pressable
      onPress={onFinish}
      accessibilityLabel="Skip intro"
      style={[StyleSheet.absoluteFill, styles.root, { opacity: 1 - fadeOut }]}
    >
      {/* Luxury alabaster backdrop + world-locked architectural micro-dot texture */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="bgAlabaster" cx="50%" cy="48%" r="70%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
            <Stop offset="72%" stopColor="#F9FCFB" stopOpacity={1} />
            <Stop offset="100%" stopColor="#EFF6F5" stopOpacity={1} />
          </RadialGradient>
          <Pattern
            id="dotTex"
            x={width / 2 + tx}
            y={height / 2 + ty}
            width={texStep}
            height={texStep}
            patternUnits="userSpaceOnUse"
          >
            <Circle
              cx={texStep * 0.5}
              cy={texStep * 0.5}
              r={texRadius}
              fill={TEAL}
              fillOpacity={0.085}
            />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#bgAlabaster)" />
        <Rect x={0} y={0} width={width} height={height} fill="url(#dotTex)" />
      </Svg>

      <View
        style={{
          width: stage,
          height: stage,
          transform: [
            { translateX: tx },
            { translateY: ty },
            { scale },
          ],
        }}
      >
        <Svg width={stage} height={stage} viewBox={`0 0 ${VB} ${VB}`}>
          <Defs>
            <LinearGradient id="mTealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#054B48" />
              <Stop offset="38%" stopColor="#0B7A75" />
              <Stop offset="72%" stopColor="#129A91" />
              <Stop offset="100%" stopColor="#065C58" />
            </LinearGradient>
            <LinearGradient id="mBevelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#99F6E4" />
              <Stop offset="50%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#2DD4BF" />
            </LinearGradient>
            <LinearGradient
              id="mSheenGrad"
              x1={`${-40 + sheenP * 180}%`}
              y1="0%"
              x2={`${0 + sheenP * 180}%`}
              y2="100%"
            >
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="45%" stopColor="#FFFFFF" stopOpacity={0.62} />
              <Stop offset="60%" stopColor="#E5C76B" stopOpacity={0.3} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
            <RadialGradient id="nodeCoreFill" cx="35%" cy="35%" r="65%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
              <Stop offset="100%" stopColor="#EEF8F7" stopOpacity={1} />
            </RadialGradient>
            <LinearGradient id="nodeRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#064E4B" />
              <Stop offset="100%" stopColor="#14B8A6" />
            </LinearGradient>
            <LinearGradient id="champagneGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#C9A227" />
              <Stop offset="50%" stopColor="#F3DF99" />
              <Stop offset="100%" stopColor="#B88E1E" />
            </LinearGradient>
            <RadialGradient id="penGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="35%" stopColor="#5EEAD4" stopOpacity={0.6} />
              <Stop offset="100%" stopColor="#14B8A6" stopOpacity={0} />
            </RadialGradient>
          </Defs>

          {/* Subtle precision framing ring revealed on zoom-out */}
          {zoomPos > 0 && (
            <Circle
              cx={200}
              cy={200}
              r={178}
              fill="none"
              stroke={TEAL}
              strokeWidth={1}
              strokeDasharray="3 9"
              strokeOpacity={0.14 * zoomPos}
            />
          )}

          {/* Layer 1: Soft ambient shadow under M */}
          <G y={7}>
            <Path
              d={M_PATH}
              stroke="#042F2E"
              strokeOpacity={0.13}
              strokeWidth={30}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={`${TOTAL_LEN} ${TOTAL_LEN}`}
              strokeDashoffset={TOTAL_LEN - drawnLen}
            />
          </G>

          {/* Layer 2: Sculpted metallic teal M body */}
          <Path
            d={M_PATH}
            stroke="url(#mTealGrad)"
            strokeWidth={28}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={`${TOTAL_LEN} ${TOTAL_LEN}`}
            strokeDashoffset={TOTAL_LEN - drawnLen}
          />

          {/* Layer 3: Crisp inner bevel highlight */}
          <G x={-1.5} y={-1.5}>
            <Path
              d={M_PATH}
              stroke="url(#mBevelGrad)"
              strokeWidth={4}
              strokeOpacity={0.34}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={`${TOTAL_LEN} ${TOTAL_LEN}`}
              strokeDashoffset={TOTAL_LEN - drawnLen}
            />
          </G>

          {/* Specular metallic shimmer sweep during hold */}
          {sheenP > 0 && sheenP < 1 && (
            <Path
              d={M_PATH}
              stroke="url(#mSheenGrad)"
              strokeWidth={26}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          )}

          {/* 5 precision-machined hollow SPLC vertex nodes (no inner dot) */}
          {PTS.map((p, i) => {
            let local = clamp((effective - CUM[i]) / 45);
            if (i === 0) local = Math.max(local, clamp(t / 450));
            const ringP = clamp((effective - CUM[i]) / 140);
            if (local <= 0) return null;
            const pop = easeOutBack(local);

            return (
              <React.Fragment key={`node-${i}`}>
                {ringP < 1 && (
                  <>
                    <Circle
                      cx={p.x}
                      cy={p.y}
                      r={20 + 40 * ringP}
                      fill="none"
                      stroke={TEAL_BRIGHT}
                      strokeOpacity={(1 - ringP) * 0.55}
                      strokeWidth={3}
                    />
                    <Circle
                      cx={p.x}
                      cy={p.y}
                      r={24 + 52 * ringP}
                      fill="none"
                      stroke={GOLD}
                      strokeOpacity={(1 - ringP) * 0.45}
                      strokeWidth={1.2}
                    />
                  </>
                )}

                {/* Soft ground shadow beneath node */}
                <Circle
                  cx={p.x}
                  cy={p.y + 4.5}
                  r={23 * pop}
                  fill="#042F2E"
                  fillOpacity={0.12}
                />

                {/* Hollow sculpted teal node ring */}
                <Circle
                  cx={p.x}
                  cy={p.y}
                  r={22 * pop}
                  fill="url(#nodeCoreFill)"
                  stroke="url(#nodeRingGrad)"
                  strokeWidth={7.5}
                />

                {/* Whisper-thin champagne-gold precision bezel */}
                <Circle
                  cx={p.x}
                  cy={p.y}
                  r={25.8 * pop}
                  fill="none"
                  stroke="url(#champagneGold)"
                  strokeWidth={1.6}
                  strokeOpacity={0.82}
                />
              </React.Fragment>
            );
          })}

          {/* Luminous radial pen spark fading cleanly on finish */}
          {penOpacity > 0 && (
            <>
              <Circle
                cx={pen.x}
                cy={pen.y}
                r={22 * penPulse}
                fill="url(#penGlow)"
                fillOpacity={penOpacity}
              />
              <Circle
                cx={pen.x}
                cy={pen.y}
                r={5.5}
                fill={BG}
                fillOpacity={penOpacity}
                stroke={TEAL}
                strokeWidth={1.5}
                strokeOpacity={penOpacity}
              />
            </>
          )}
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    overflow: 'hidden',
  },
});
