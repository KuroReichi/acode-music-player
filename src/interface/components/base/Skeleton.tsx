import React from "react";
import clsx from "clsx";
import { css, keyframes } from "@kuro/css";

// :P ~ Kuro

type SkeletonVariant = "rectangular" | "rectangle" | "circular";

interface SkeletonProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
	width?: React.CSSProperties["width"];
	height?: React.CSSProperties["height"];
	variant?: SkeletonVariant;
	slope?: number;
	style?: React.CSSProperties;
}

export function Skeleton({
	width,
	height,
	variant = "rectangular",
	slope = 0,
	style,
	className,
	...props
}: SkeletonProps) {
	const resolvedWidth = width ?? (variant === "circular" ? 40 : "100%");
	const resolvedHeight =
		height ??
		(variant === "circular" ? resolvedWidth : variant === "rectangle" ? "auto" : "1rem");

	const shimmer = keyframes({
		"0%": {
			transform: `rotate(${slope}deg) translateX(-100%)`
		},
		"100%": {
			transform: `rotate(${slope}deg) translateX(100%)`
		}
	});

	return (
		<span
			{...props}
			aria-hidden="true"
			className={clsx(
				css({
					display: "block",
					position: "relative",
					overflow: "hidden",
					flexShrink: 0,
					backgroundColor: "var(--secondary-color)",
					borderRadius: "4px",
					aspectRatio: variant === "rectangle" ? "1 / 1" : undefined,
					"&::after": {
						content: '""',
						position: "absolute",
						top: "-100%",
						bottom: "-100%",
						left: "-50%",
						width: "200%",
						backgroundImage:
							"linear-gradient(90deg, transparent, color-mix(in srgb, var(--primary-color) 50%, transparent), transparent)",
						animation: `${shimmer} 0.7s ease-in-out infinite`,
						willChange: "transform"
					},
					"@media (prefers-reduced-motion: reduce)": {
						"&::after": {
							animation: "none"
						}
					}
				}),
				className
			)}
			style={{
				width: resolvedWidth,
				height: resolvedHeight,
				borderRadius: variant === "circular" ? "50%" : undefined,
				...style
			}}
		/>
	);
}
