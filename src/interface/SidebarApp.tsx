import React from "react";
import { PageProvider, TracksProvider } from "src/context";
import AppBar from "./layout/AppBar";
import Content from "./layout/AppContent";
import AppNav from "./layout/AppNav";

export default function SidebarApp(): React.JSX.Element {
	return (
		<PageProvider>
			<TracksProvider>
				<AppBar />
				<Content />
				<AppNav />
			</TracksProvider>
		</PageProvider>
	);
}
