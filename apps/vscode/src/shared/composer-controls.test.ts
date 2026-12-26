import { describe, it } from "bun:test"
import assert from "node:assert/strict"
import packageJson from "../../package.json"
import { TOP_BAR_BUTTON_SETTINGS } from "./composer-controls"

const titleBar = packageJson.contributes.menus["view/title"]

describe("title bar buttons in package.json", () => {
	it("ties every optional button to the context key of its setting", () => {
		const contextKeys = titleBar.flatMap(({ when }) => when.match(/(?<=cline\.)show\w+/g) ?? [])
		assert.deepEqual(contextKeys.sort(), [...TOP_BAR_BUTTON_SETTINGS].sort())
	})

	it("has no New Task, Account or Add Files button", () => {
		const removed = ["cline.plusButtonClicked", "cline.accountButtonClicked", "cline.addFilesButtonClicked"]
		assert.ok(!titleBar.some(({ command }) => removed.includes(command)))
	})

	it("only shows declared commands with an icon", () => {
		for (const { command } of titleBar) {
			assert.ok(packageJson.contributes.commands.find((entry) => entry.command === command)?.icon, command)
		}
	})
})
