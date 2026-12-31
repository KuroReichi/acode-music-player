import React from "react";
import type { PageDefinition } from "src/types/PageDefinition";
import routeRegistrations from "src/interface/routes/*";
import type { Orientation } from "./Orientation";
import { useOrientation } from "./Orientation";

interface PageContextValue {
	registeredPages: PageDefinition[];
	pages: PageDefinition[];
	orientation: Orientation;
	activePage: PageDefinition;
	activePageIndex: number;
	setActivePageIndex: React.Dispatch<React.SetStateAction<number>>;
}

const pages: PageDefinition[] = routeRegistrations
	.map((registration) => registration.page)
	.sort((firstPage, secondPage) => firstPage.index - secondPage.index);
const PageContext = React.createContext<PageContextValue | null>(null);

export function PageProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
	if (pages.length === 0) {
		throw new Error("PageProvider requires at least one registered route.");
	}

	const [orientation] = useOrientation();
	const availablePages = React.useMemo(
		() =>
			pages.filter(
				(page) => page.orientation === undefined || page.orientation === orientation
			),
		[orientation]
	);
	const [storedActivePageIndex, setStoredActivePageIndex] = React.useState(pages[0].index);
	const activePage =
		availablePages.find((page) => page.index === storedActivePageIndex) ??
		availablePages[0] ??
		pages[0];
	const activePageIndex = activePage.index;
	const setActivePageIndex = React.useCallback<React.Dispatch<React.SetStateAction<number>>>(
		(requestedIndex) => {
			setStoredActivePageIndex((currentIndex) => {
				const visibleCurrentIndex = availablePages.some(
					(page) => page.index === currentIndex
				)
					? currentIndex
					: activePageIndex;
				const nextIndex =
					typeof requestedIndex === "function"
						? requestedIndex(visibleCurrentIndex)
						: requestedIndex;
				return availablePages.some((page) => page.index === nextIndex)
					? nextIndex
					: visibleCurrentIndex;
			});
		},
		[activePageIndex, availablePages]
	);

	React.useEffect(() => {
		if (storedActivePageIndex !== activePageIndex) {
			setStoredActivePageIndex(activePageIndex);
		}
	}, [activePageIndex, storedActivePageIndex]);

	const value = React.useMemo(
		() => ({
			registeredPages: pages,
			pages: availablePages,
			orientation,
			activePage,
			activePageIndex,
			setActivePageIndex
		}),
		[pages, availablePages, orientation, activePage, activePageIndex, setActivePageIndex]
	);

	return React.createElement(PageContext.Provider, { value }, children);
}

export function usePage(): PageContextValue {
	const context = React.useContext(PageContext);

	if (!context) {
		throw new Error("usePage must be used within PageProvider");
	}

	return context;
}
