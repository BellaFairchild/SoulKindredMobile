import React, { useId } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  FeGaussianBlur,
  Filter,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import type { AuroraEmotion } from "@/lib/auroraMood";

type OrbPalette = {
  stops: [string, string, string, string];
  glow: string;
  stroke: string;
};

const PALETTES: Record<AuroraEmotion, OrbPalette> = {
  Tired: { stops: ["#EEF0FF", "#9AA3DC", "#4E5699", "#2F356E"], glow: "#9AA3DC", stroke: "#EEF0FF" },
  Happy: { stops: ["#FFFBE0", "#FFD84D", "#F2A21E", "#C9780A"], glow: "#FFD84D", stroke: "#FFFBE0" },
  Energized: { stops: ["#F2FEFF", "#4FE3FF", "#0E8FD6", "#075E9E"], glow: "#4FE3FF", stroke: "#F2FEFF" },
  Calm: { stops: ["#F1FBFF", "#8FD6F7", "#3C93D6", "#22659F"], glow: "#8FD6F7", stroke: "#F1FBFF" },
  Thoughtful: { stops: ["#F6EEFF", "#B48CF5", "#6D3FD1", "#4A2499"], glow: "#B48CF5", stroke: "#F6EEFF" },
  Stressed: { stops: ["#FFE3C9", "#FF8A4C", "#E23B2E", "#9E1F1C"], glow: "#FF8A4C", stroke: "#FFE3C9" },
};

function Spark({ x, y, scale, opacity }: { x: number; y: number; scale: number; opacity: number }) {
  return (
    <Path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M0 -6 C.6 -1.6 1.6 -.6 6 0 C1.6 .6 .6 1.6 0 6 C-.6 1.6 -1.6 .6 -6 0 C-1.6 -.6 -.6 -1.6 0 -6Z"
      fill={opacity === 1 ? "#CFFBFF" : opacity > 0.88 ? "#CFFBFF" : "#FFFFFF"}
      opacity={opacity}
    />
  );
}

function Face({ mood }: { mood: AuroraEmotion }) {
  if (mood === "Tired") {
    return (
      <>
        <Path d="M78 24 A20 20 0 1 0 96 50 A15 15 0 1 1 78 24Z" fill="#F4F1D0" opacity={0.95} />
        <Path d="M36 56 Q42 60 48 56" stroke="#1E2250" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path d="M72 56 Q78 60 84 56" stroke="#1E2250" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Ellipse cx={60} cy={72} rx={4} ry={3} fill="#1E2250" />
        <SvgText x={30} y={36} fontWeight="800" fontSize={11} fill="#E6E9FF" opacity={0.9}>z</SvgText>
      </>
    );
  }
  if (mood === "Happy") {
    return (
      <>
        <Ellipse cx={37} cy={66} rx={6} ry={3.4} fill="#FF9A5A" opacity={0.55} />
        <Ellipse cx={83} cy={66} rx={6} ry={3.4} fill="#FF9A5A" opacity={0.55} />
        <Path d="M36 56 Q42 48 48 56" stroke="#6B3A05" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path d="M72 56 Q78 48 84 56" stroke="#6B3A05" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path d="M46 68 Q60 82 74 68" stroke="#6B3A05" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      </>
    );
  }
  if (mood === "Energized") {
    return (
      <>
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={`ray-${i}`} transform={`rotate(${i * 30} 60 60)`} d="M60 33 L63 47 L57 47Z" fill="#FFFFFF" opacity={0.9} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={`ray2-${i}`} transform={`rotate(${15 + i * 30} 60 60)`} d="M60 38 L62 47 L58 47Z" fill="#D6FAFF" opacity={0.8} />
        ))}
        <Circle cx={60} cy={60} r={11} fill="#FFFFFF" />
        <Circle cx={60} cy={60} r={6} fill="#E6FCFF" />
        <Circle cx={50} cy={58} r={1.8} fill="#075E9E" />
        <Circle cx={70} cy={58} r={1.8} fill="#075E9E" />
        <Path d="M55 63 Q60 67 65 63" stroke="#075E9E" strokeWidth={2} strokeLinecap="round" fill="none" />
      </>
    );
  }
  if (mood === "Calm") {
    return (
      <>
        <Ellipse cx={37} cy={66} rx={6} ry={3.4} fill="#F7A8C4" opacity={0.55} />
        <Ellipse cx={83} cy={66} rx={6} ry={3.4} fill="#F7A8C4" opacity={0.55} />
        <Path d="M36 55 Q42 61 48 55" stroke="#123E66" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path d="M72 55 Q78 61 84 55" stroke="#123E66" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path d="M50 69 Q60 77 70 69" stroke="#123E66" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      </>
    );
  }
  if (mood === "Thoughtful") {
    return (
      <>
        <Path d="M35 47 Q41 44 47 47" stroke="#2E1266" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path d="M73 45 Q79 47 85 46" stroke="#2E1266" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Circle cx={42} cy={55} r={3.2} fill="#2E1266" />
        <Circle cx={78} cy={55} r={3.2} fill="#2E1266" />
        <Path d="M52 72 Q60 69 68 72" stroke="#2E1266" strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Path transform="translate(90 30) scale(1.25)" d="M0 -6 C.6 -1.6 1.6 -.6 6 0 C1.6 .6 .6 1.6 0 6 C-.6 1.6 -1.6 .6 -6 0 C-1.6 -.6 -.6 -1.6 0 -6Z" fill="#E9DCFF" />
        <SvgText x={90} y={35} fontWeight="900" fontSize={15} fill="#FFFFFF" textAnchor="middle">?</SvgText>
      </>
    );
  }
  return (
    <>
      <Path d="M35 47 L48 52" stroke="#5A0E0C" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <Path d="M85 47 L72 52" stroke="#5A0E0C" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <Circle cx={43} cy={58} r={3.2} fill="#5A0E0C" />
      <Circle cx={77} cy={58} r={3.2} fill="#5A0E0C" />
      <Path d="M48 68 h24 a3 3 0 0 1 3 3 v4 a3 3 0 0 1 -3 3 h-24 a3 3 0 0 1 -3 -3 v-4 a3 3 0 0 1 3 -3Z" fill="#FFF6EE" stroke="#5A0E0C" strokeWidth={2} />
      <Path d="M54 68 v10 M60 68 v10 M66 68 v10 M48 73 h24" stroke="#5A0E0C" strokeWidth={1.4} />
    </>
  );
}

export function MoodOrb({ mood, size }: { mood: AuroraEmotion; size: number }) {
  const uid = useId().replace(/:/g, "");
  const palette = PALETTES[mood];
  const go = `go-${uid}`;
  const glo = `glo-${uid}`;
  const ro = `ro-${uid}`;
  const blur = `blur-${uid}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <RadialGradient id={go} cx="36%" cy="30%" r="78%">
          <Stop offset="0" stopColor={palette.stops[0]} />
          <Stop offset="0.38" stopColor={palette.stops[1]} />
          <Stop offset="0.82" stopColor={palette.stops[2]} />
          <Stop offset="1" stopColor={palette.stops[3]} />
        </RadialGradient>
        <RadialGradient id={glo} cx="50%" cy="50%" r="50%">
          <Stop offset="0.55" stopColor={palette.glow} stopOpacity="0" />
          <Stop offset="0.78" stopColor={palette.glow} stopOpacity="0.38" />
          <Stop offset="1" stopColor="#5CEBFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={ro} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#9DF6FF" stopOpacity="0.35" />
          <Stop offset="0.5" stopColor="#CFFBFF" />
          <Stop offset="1" stopColor="#67F3FF" stopOpacity="0.45" />
        </LinearGradient>
        <Filter id={blur} x="-40%" y="-40%" width="180%" height="180%">
          <FeGaussianBlur stdDeviation="2.2" />
        </Filter>
      </Defs>
      <Circle cx={60} cy={60} r={58} fill={`url(#${glo})`} />
      <G transform="rotate(-18 60 60)">
        <Ellipse cx={60} cy={62} rx={54} ry={17} fill="none" stroke="#5CEBFF" strokeWidth={5} opacity={0.55} filter={`url(#${blur})`} />
        <Ellipse cx={60} cy={62} rx={54} ry={17} fill="none" stroke={`url(#${ro})`} strokeWidth={2.4} />
      </G>
      <Circle cx={60} cy={60} r={31} fill={`url(#${go})`} />
      <Circle cx={60} cy={60} r={31} fill="none" stroke={palette.stroke} strokeOpacity={0.45} strokeWidth={1.2} />
      <Ellipse cx={48} cy={42} rx={11} ry={6.5} transform="rotate(-32 48 42)" fill="#FFFFFF" opacity={0.62} />
      <Ellipse cx={44} cy={50} rx={3} ry={2} fill="#FFFFFF" opacity={0.5} />
      <G transform="rotate(-18 60 60)">
        <Path d="M8 68 A54 17 0 0 0 112 68" fill="none" stroke="#D8FCFF" strokeWidth={2.6} strokeLinecap="round" opacity={0.95} />
      </G>
      <Face mood={mood} />
      <Spark x={16} y={30} scale={0.9} opacity={1} />
      <Spark x={104} y={86} scale={0.75} opacity={0.9} />
      <Spark x={98} y={20} scale={0.55} opacity={0.85} />
    </Svg>
  );
}
