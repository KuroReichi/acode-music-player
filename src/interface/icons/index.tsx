import React from "react";

const outlineIconProps: React.SVGProps<SVGSVGElement> = {
	width: "1.5rem",
	height: "1.5rem",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round",
	"aria-hidden": true
};

function Main(): React.JSX.Element {
	return (
		<svg {...outlineIconProps}>
			<path d="M9 18V5l12-2v13" />
			<circle
				cx="6"
				cy="18"
				r="3"
			/>
			<circle
				cx="18"
				cy="16"
				r="3"
			/>
		</svg>
	);
}

function Playlist(): React.JSX.Element {
	return (
		<svg {...outlineIconProps}>
			<path d="M8 6h13M8 12h13M8 18h13" />
			<path d="M3 6h.01M3 12h.01M3 18h.01" />
		</svg>
	);
}

function Settings(): React.JSX.Element {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="1.5rem"
			fill="currentColor"
			viewBox="0 0 256 256">
			<path d="M237.94,107.21a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A111.92,111.92,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.63a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z"></path>
		</svg>
	);
}

function Brand(): React.JSX.Element {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="2rem"
			fill="var(--active-color)"
			viewBox="0 0 256 256"
			aria-hidden="true">
			<path
				d="M208,96v64H48V96Z"
				opacity="0.2"
			/>
			<path d="M56,96v64a8,8,0,0,1-16,0V96a8,8,0,0,1,16,0ZM88,24a8,8,0,0,0-8,8V224a8,8,0,0,0,16,0V32A8,8,0,0,0,88,24Zm40,32a8,8,0,0,0-8,8V192a8,8,0,0,0,16,0V64A8,8,0,0,0,128,56Zm40,32a8,8,0,0,0-8,8v64a8,8,0,0,0,16,0V96A8,8,0,0,0,168,88Zm40-16a8,8,0,0,0-8,8v96a8,8,0,0,0,16,0V80A8,8,0,0,0,208,72Z" />
		</svg>
	);
}

function FloatingPlayer(): React.JSX.Element {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="1.5rem"
			fill="var(--button-text-color)"
			viewBox="0 0 256 256"
			aria-hidden="true">
			<path
				d="M192,88V200a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V88a8,8,0,0,1,8-8H184A8,8,0,0,1,192,88Z"
				opacity="0.2"
			/>
			<path d="M184,72H40A16,16,0,0,0,24,88V200a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V88A16,16,0,0,0,184,72Zm0,128H40V88H184V200ZM232,56V176a8,8,0,0,1-16,0V56H64a8,8,0,0,1,0-16H216A16,16,0,0,1,232,56Z" />
		</svg>
	);
}

const Icons = { Main, Playlist, Settings, Brand, FloatingPlayer };

export default Icons;
