import styled from "styled-components"
import { CODE_BLOCK_BG_COLOR } from "./CodeBlock"

interface PopupModalContainerProps {
	/** Distance from the top of the webview to the bottom of the button that opened the popup. */
	$menuPosition: number
	/** Omit when the button is outside the webview, so there is nothing to point at. */
	$arrowPosition?: number
}

/**
 * Shared styled container for the popups of the top bar (ServersToggle, ClineRulesToggle).
 * Opens downwards, with an arrow pointing at the button.
 */
const PopupModalContainer = styled.div<PopupModalContainerProps>`
	position: fixed;
	left: 10px;
	right: 10px;
	top: ${(props) => props.$menuPosition + 6}px;
	display: flex;
	flex-direction: column;
	max-height: calc(100vh - 100px);
	background: ${CODE_BLOCK_BG_COLOR};
	border: 1px solid var(--vscode-editorGroup-border);
	border-radius: 6px;
	z-index: 49;
	overscroll-behavior: contain;

	&::after {
		content: "";
		display: ${(props) => (props.$arrowPosition === undefined ? "none" : "block")};
		position: absolute;
		top: -6px;
		right: ${(props) => (props.$arrowPosition ?? 0) - 10}px;
		height: 10px;
		width: 10px;
		transform: rotate(45deg);
		border-left: 1px solid var(--vscode-editorGroup-border);
		border-top: 1px solid var(--vscode-editorGroup-border);
		background: ${CODE_BLOCK_BG_COLOR};
		z-index: -1;
	}
`

export default PopupModalContainer
