import React from "react";
import type { PageDefinition } from "src/types/PageDefinition";
import routeRegistrations from "src/interface/routes/*";

interface PageContextValue {
	pages: PageDefinition[];
	activePage: PageDefinition;
	activePageIndex: number;
	setActivePageIndex: React.Dispatch<React.SetStateAction<number>>;
}

const pages: PageDefinition[] = routeRegistrations
	.map((registration) => registration.page)
	.sort((firstPage, secondPage) => firstPage.index - secondPage.index);
const PageContext = React.createContext<PageContextValue | null>(null);

export function PageProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
	const [activePageIndex, setActivePageIndex] = React.useState(pages[0].index);
	const activePage = pages.find((page) => page.index === activePageIndex) ?? pages[0];
	const value = { pages, activePage, activePageIndex, setActivePageIndex };

	return React.createElement(PageContext.Provider, { value }, children);
}

export function usePage(): PageContextValue {
	const context = React.useContext(PageContext);

	if (!context) {
		throw new Error("usePage must be used within PageProvider");
	}

	return context;
}
