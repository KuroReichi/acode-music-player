export interface LibraryItem {
	name: string;
	type: "file" | "folder";
	url: string;
	size?: number;
	modifiedDate?: number;
	statResolved?: boolean;
	children?: LibraryItem[];
	isOpen?: boolean;
	isLoaded?: boolean;
}
