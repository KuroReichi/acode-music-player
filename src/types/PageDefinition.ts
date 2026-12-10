import type { ComponentType, ReactNode } from "react";

export interface PageDefinition {
	index: number;
	label: string;
	icon: ReactNode;
	component: ComponentType;
}

export interface PageRegistration {
	page: PageDefinition;
}
