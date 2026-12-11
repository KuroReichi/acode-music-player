import type { ComponentType, ReactNode } from "react";

export interface PageDefinition {
	index: number;
	label: string;
	icon: IconTypes;
	component: ComponentType;
}

export interface PageRegistration {
	page: PageDefinition;
}
