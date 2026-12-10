import React from "react";
import AppBar from "./layout/AppBar";
import Content from "./layout/AppContent";
import AppNav from "./layout/AppNav";
import { PageProvider } from "src/context";

export default function SidebarApp(): React.JSX.Element {
	return (
		<PageProvider>
			<AppBar />
			<Content />
			<AppNav />
		</PageProvider>
	);
}
