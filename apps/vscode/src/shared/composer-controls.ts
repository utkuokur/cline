/** Composer controls that the VS Code title bar offers as buttons. */
export type ComposerControl = "model" | "context" | "files" | "servers" | "rules"

/**
 * General settings that show or hide a button of the top bar. In VS Code, the button's `when` clause in package.json
 * tests the context key `cline.<setting>`.
 */
export const TOP_BAR_BUTTON_SETTINGS = [
	"showModelButton",
	"showAddContextButton",
	"showMcpServersButton",
	"showRulesButton",
] as const

export type TopBarButtonSetting = (typeof TOP_BAR_BUTTON_SETTINGS)[number]
