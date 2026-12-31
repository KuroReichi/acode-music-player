import React from "react";
import { css } from "@kuro/css";
import type { LibraryItem } from "src/types/LibraryItem";
import showLibraryItemActionMenu from "./LibraryItemActionMenu";

interface LibraryItemActionsProps {
	item: LibraryItem;
	onAddToQueue: (item: LibraryItem) => void;
	onRefreshFolder: (folderUrl: string) => void;
	onRemoveFromLibrary: (item: LibraryItem) => void;
}

export default function LibraryItemActions({
	item,
	onAddToQueue,
	onRefreshFolder,
	onRemoveFromLibrary
}: LibraryItemActionsProps): React.JSX.Element {
	return (
		<span
			className={css({
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
				width: "28px !important",
				height: "28px !important",
				marginRight: "4px",
				".icon": {
					borderRadius: "8px",
					fontSize: "inherit",
					opacity: 0.55,
					width: "28px !important",
					height: "28px !important"
				}
			})}>
			<span
				className="icon more_vert more-actions"
				title="More"
				aria-label={"Actions for " + item.name}
				role="button"
				tabIndex={0}
				data-action="menu"
				onClick={(event) => {
					event.stopPropagation();
					void showLibraryItemActionMenu({
						item,
						isRoot: true,
						onAddToQueue,
						onRefreshFolder,
						onRemoveFromLibrary
					});
				}}
				onKeyDown={(event) => {
					if (event.key !== "Enter" && event.key !== " ") return;
					event.preventDefault();
					event.stopPropagation();
					void showLibraryItemActionMenu({
						item,
						isRoot: true,
						onAddToQueue,
						onRefreshFolder,
						onRemoveFromLibrary
					});
				}}
			/>
		</span>
	);
}
