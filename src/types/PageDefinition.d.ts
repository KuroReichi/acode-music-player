import type { ComponentType } from "react";
import type { Orientation } from "src/context/lib/Orientation";

export interface PageDefinition {
	index: number;
	orientation?: Orientation;
	label: string;
	icon: IconTypes;
	component: ComponentType;
}

export interface PageRegistration {
	page: PageDefinition;
}
