import { css } from "@kuro/css";

export default {
	screen: css({
		display: "flex",
		flexDirection: "column",
		boxSizing: "border-box",
		minHeight: 0,
		gap: "1.25rem",
		padding: "1rem",
		color: "var(--primary-text-color)",
		overflowY: "auto",
		overscrollBehavior: "contain"
	}),
	content: css({
		width: "100%",
		maxWidth: "42rem",
		margin: "0 auto",
		display: "flex",
		flexDirection: "column",
		gap: "1.25rem"
	}),
	header: css({
		display: "flex",
		flexDirection: "column",
		gap: "0.35rem",
		"h1": { margin: 0, fontSize: "1.75rem", letterSpacing: "-0.04em" },
		"p": { margin: 0, opacity: 0.65, fontSize: "0.9rem" }
	}),
	categoryList: css({ display: "flex", flexDirection: "column", gap: "0.65rem" }),
	category: css({
		display: "flex",
		alignItems: "center",
		gap: "1rem",
		width: "100%",
		padding: "0.9rem 1rem",
		border: "1px solid var(--secondary-color)",
		borderRadius: "0.85rem",
		background: "var(--secondary-color)",
		color: "var(--primary-text-color)",
		textAlign: "left",
		cursor: "pointer",
		transition: "transform 150ms ease, border-color 150ms ease",
		"&:hover": { transform: "translateY(-1px)", borderColor: "var(--active-color)" },
		"&:focus-visible": { outline: "2px solid var(--active-color)", outlineOffset: "2px" }
	}),
	categoryIcon: css({
		width: "2.75rem",
		height: "2.75rem",
		flexShrink: 0,
		display: "grid",
		placeItems: "center",
		borderRadius: "0.75rem",
		background: "var(--active-color)",
		color: "var(--button-text-color)",
		fontSize: "1.25rem"
	}),
	categoryText: css({
		flex: 1,
		minWidth: 0,
		"strong": { display: "block", fontSize: "0.95rem" },
		"span": { display: "block", marginTop: "0.25rem", opacity: 0.65, fontSize: "0.8rem" }
	}),
	arrow: css({ opacity: 0.55, fontSize: "1.5rem" }),
	back: css({
		alignSelf: "flex-start",
		padding: "0.45rem 0.7rem",
		border: "1px solid var(--secondary-color)",
		borderRadius: "0.55rem",
		background: "transparent",
		color: "var(--primary-text-color)",
		cursor: "pointer"
	}),
	panel: css({
		padding: "1rem",
		border: "1px solid var(--secondary-color)",
		borderRadius: "0.85rem",
		background: "var(--secondary-color)",
		"h2": { margin: 0, fontSize: "1rem" },
		"p": { margin: "0.35rem 0 0", opacity: 0.65, fontSize: "0.8rem" }
	}),
	options: css({ display: "flex", gap: "0.5rem", marginTop: "1rem" }),
	option: css({
		flex: 1,
		padding: "0.65rem 0.5rem",
		border: "1px solid transparent",
		borderRadius: "0.55rem",
		background: "color-mix(in srgb, var(--primary-text-color) 7%, transparent)",
		color: "var(--primary-text-color)",
		cursor: "pointer",
		"&[aria-pressed=true]": {
			background: "var(--active-color)",
			color: "var(--button-text-color)"
		}
	}),
	colors: css({ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginTop: "1rem" }),
	color: css({
		width: "2rem",
		height: "2rem",
		border: "3px solid transparent",
		borderRadius: "50%",
		cursor: "pointer",
		"&[aria-pressed=true]": { borderColor: "var(--primary-text-color)" }
	}),
	setting: css({
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: "1rem",
		marginTop: "1rem",
		"strong": { fontSize: "0.9rem" },
		"span": { display: "block", marginTop: "0.2rem", opacity: 0.65, fontSize: "0.78rem" }
	}),
	toggle: css({
		width: "3rem",
		height: "1.7rem",
		flexShrink: 0,
		padding: "0.2rem",
		border: "none",
		borderRadius: "2rem",
		background: "color-mix(in srgb, var(--primary-text-color) 25%, transparent)",
		cursor: "pointer",
		"&::after": {
			content: '""',
			display: "block",
			width: "1.3rem",
			height: "1.3rem",
			borderRadius: "50%",
			background: "white",
			transition: "transform 150ms ease"
		},
		"&[aria-pressed=true]": { background: "var(--active-color)" },
		"&[aria-pressed=true]::after": { transform: "translateX(1.3rem)" }
	})
};
