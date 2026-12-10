import React from "react";
import type { PageRegistration } from "src/types/PageDefinition";
import Icons from "src/interface/icons";

export default (): PageRegistration => {
	return {
		page: {
			index: 2,
			label: "Settings",
			icon: <Icons.Settings />,
			component: () => {
				// Kerjakna
				return (
					<React.Fragment>
						<h1>Faris Coli</h1>
					</React.Fragment>
				);
			}
		}
	};
};
// test