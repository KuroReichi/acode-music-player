import React from "react";

export function useFloatingPlayer(): [boolean, React.Dispatch<React.SetStateAction<boolean>>] {
	const [isOpen, setOpen] = React.useState<boolean>(false);

	return [isOpen, setOpen];
}
