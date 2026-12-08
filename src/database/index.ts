import plugin from "../../plugin.json";

type DataType = string | number | boolean | object | null;

interface DataStructure {
	data: DataType;
	type: string;
}

export default class {
	private key = `miawdb?${plugin.id}`;
	private getKey = (name: string) => `${this.key}:${name}`;

	set = (name: string, data: DataType): void => {
		localStorage.setItem(
			this.getKey(name),
			JSON.stringify({
				data,
				type: typeof data
			})
		);
	};

	get = (name: string): DataStructure | null => {
		const raw = localStorage.getItem(this.getKey(name));

		if (raw === null) return null;

		try {
			return JSON.parse(raw) as DataStructure;
		} catch {
			return null;
		}
	};

	delete = (name: string): void => {
		localStorage.removeItem(this.getKey(name));
	};

	has = (name: string): boolean => {
		return localStorage.getItem(this.getKey(name)) !== null;
	};

	clear = (): void => {
		Object.keys(localStorage)
			.filter((key) => key.startsWith(`${this.key}:`))
			.forEach((key) => localStorage.removeItem(key));
	};
}
