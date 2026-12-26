import { UpdateSettingsRequest } from "@shared/proto/cline/state"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { updateSettings } from "./updateSettings"

const updateTopBarButtons = vi.hoisted(() => vi.fn())
vi.mock("@core/webview", () => ({ WebviewProvider: { getInstance: () => ({ updateTopBarButtons }) } }))

function makeController() {
	return {
		stateManager: { setGlobalState: vi.fn() },
		postStateToWebview: vi.fn().mockResolvedValue(undefined),
	}
}

describe("updateSettings top bar buttons", () => {
	beforeEach(() => updateTopBarButtons.mockReset())

	it("stores a changed button before the host redraws the top bar", async () => {
		const controller = makeController()
		updateTopBarButtons.mockImplementation(() => {
			expect(controller.stateManager.setGlobalState).toHaveBeenCalledWith("showRulesButton", false)
		})

		await updateSettings(controller as never, UpdateSettingsRequest.create({ showRulesButton: false }))

		expect(controller.stateManager.setGlobalState).toHaveBeenCalledTimes(1)
		expect(updateTopBarButtons).toHaveBeenCalledTimes(1)
	})

	it("leaves the top bar alone for other settings", async () => {
		await updateSettings(makeController() as never, UpdateSettingsRequest.create({ showCost: false }))

		expect(updateTopBarButtons).not.toHaveBeenCalled()
	})
})
