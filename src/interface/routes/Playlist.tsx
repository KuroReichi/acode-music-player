import React from "react";
import type { PageRegistration } from "src/types/PageDefinition";
import Icons from "src/interface/icons";

export default (): PageRegistration => {
	return {
		page: {
			index: 1,
			label: "Playlist",
			icon: <Icons.Playlist />,
			component: () => {
				return (
					<React.Fragment>
						<header>
							<h1>Playlist</h1>
						</header>
					</React.Fragment>
				);
			}
		}
	};
};
