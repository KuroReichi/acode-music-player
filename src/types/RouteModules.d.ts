declare module "src/interface/routes/*" {
	import type { PageRegistration } from "src/types/PageDefinition";

	const routeRegistrations: PageRegistration[];
	export default routeRegistrations;
}
