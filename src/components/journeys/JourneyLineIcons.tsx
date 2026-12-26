import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { JourneyDestinationId } from "../../../convex/lib/journeys";

type IconProps = {
    color: string;
    size?: number;
};

function LineSvg({
    color,
    size = 24,
    children,
}: IconProps & { children: React.ReactNode }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            {children}
        </Svg>
    );
}

export function CheckMarkIcon({ color, size = 14 }: IconProps) {
    return (
        <LineSvg color={color} size={size}>
            <Path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke={color}
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </LineSvg>
    );
}

export function PlayCueIcon({ color, size = 14 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path d="M8 5.2v13.6L19.2 12z" fill={color} />
        </Svg>
    );
}

export function PauseCueIcon({ color, size = 14 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
            <Rect x="6.5" y="5" width="3.6" height="14" rx="1" fill={color} />
            <Rect x="13.9" y="5" width="3.6" height="14" rx="1" fill={color} />
        </Svg>
    );
}

export function BatterySaverIcon({ color, size = 22 }: IconProps) {
    return (
        <LineSvg color={color} size={size}>
            <Rect
                x="2.5"
                y="7"
                width="16"
                height="10"
                rx="2.5"
                stroke={color}
                strokeWidth={1.9}
            />
            <Path d="M21 10.5v3" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
            <Path d="M6 10v4M9.5 10v4" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        </LineSvg>
    );
}

export function AmbientWavesIcon({ color, size = 22 }: IconProps) {
    return (
        <LineSvg color={color} size={size}>
            <Path
                d="M3 9c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0"
                stroke={color}
                strokeWidth={1.9}
                strokeLinecap="round"
            />
            <Path
                d="M3 15c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0"
                stroke={color}
                strokeWidth={1.9}
                strokeLinecap="round"
            />
        </LineSvg>
    );
}

export function SanctuaryLineIcon({
    destinationId,
    color,
    size = 24,
}: IconProps & { destinationId: JourneyDestinationId }) {
    const stroke = {
        stroke: color,
        strokeWidth: 1.9,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
    };

    if (destinationId === "companion_cabin") {
        return (
            <LineSvg color={color} size={size}>
                <Path d="M3 11.5 12 4l9 7.5" {...stroke} />
                <Path d="M5.5 10v10h13V10" {...stroke} />
                <Path d="M10 20v-5.5h4V20" {...stroke} />
                <Path d="M16.5 7V4.5h2V8.3" {...stroke} />
            </LineSvg>
        );
    }

    if (destinationId === "reflection_lake") {
        return (
            <LineSvg color={color} size={size}>
                <Path d="M3 9c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0" {...stroke} />
                <Path d="M3 14c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0" {...stroke} />
                <Path d="M3 19c1.5-1.4 3-1.4 4.5 0s3 1.4 4.5 0 3-1.4 4.5 0 3 1.4 4.5 0" {...stroke} />
                <Circle cx="17.5" cy="4.5" r="1.8" {...stroke} />
            </LineSvg>
        );
    }

    if (destinationId === "worry_fire") {
        return (
            <LineSvg color={color} size={size}>
                <Path
                    d="M12 3c.6 3 3.2 4.3 4.4 6.6A6.5 6.5 0 0 1 12 21a6.5 6.5 0 0 1-4.4-11.4C8.6 8.6 9.4 7.4 9.6 6c1 .8 1.6 1.7 1.9 2.8C12 7.2 12.2 5 12 3Z"
                    {...stroke}
                />
                <Path
                    d="M12 21c-1.7 0-3-1.3-3-3 0-1.6 1.4-2.4 3-4.5 1.6 2.1 3 2.9 3 4.5 0 1.7-1.3 3-3 3Z"
                    {...stroke}
                />
            </LineSvg>
        );
    }

    if (destinationId === "serenity_garden") {
        return (
            <LineSvg color={color} size={size}>
                <Path d="M5 19C5 10.5 10.5 5 20 4.5 19.5 14 14 19.5 5 19Z" {...stroke} />
                <Path d="M5 19c3-4.5 6.5-8 11-10.5" {...stroke} />
                <Path d="M4 21c.3-.8.6-1.4 1-2" {...stroke} />
            </LineSvg>
        );
    }

    return (
        <LineSvg color={color} size={size}>
            <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" {...stroke} />
            <Path d="M17 3.5v3M15.5 5h3" {...stroke} />
        </LineSvg>
    );
}
