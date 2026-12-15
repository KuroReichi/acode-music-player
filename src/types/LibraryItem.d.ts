export interface LibraryItem {
	name: string;
	type: "file" | "folder";
	url: string;
	children?: LibraryItem[];
	isOpen?: boolean;
	isLoaded?: boolean;
}
