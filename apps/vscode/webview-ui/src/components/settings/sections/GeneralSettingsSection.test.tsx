import { fireEvent, render, screen } from "@testing-library/react"
import type { ChangeEvent, PropsWithChildren } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import GeneralSettingsSection from "./GeneralSettingsSection"

const mocks = vi.hoisted(() => ({
	updateSetting: vi.fn(),
	showCost: undefined as boolean | undefined,
}))

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({
		remoteConfigSettings: {},
		showCost: mocks.showCost,
		telemetrySetting: "unset",
	}),
}))

vi.mock("@vscode/webview-ui-toolkit/react", () => ({
	VSCodeCheckbox: ({
		children,
		checked,
		onChange,
	}: PropsWithChildren<{
		checked?: boolean
		onChange?: (event: ChangeEvent<HTMLInputElement>) => void
	}>) => (
		<label>
			<input checked={checked} onChange={onChange} type="checkbox" />
			{children}
		</label>
	),
	VSCodeLink: ({ children }: PropsWithChildren) => <span>{children}</span>,
}))

vi.mock("@/components/ui/tooltip", () => ({
	Tooltip: ({ children }: PropsWithChildren) => <>{children}</>,
	TooltipContent: ({ children }: PropsWithChildren) => <>{children}</>,
	TooltipTrigger: ({ children }: PropsWithChildren) => <>{children}</>,
}))

vi.mock("../PreferredLanguageSetting", () => ({ default: () => null }))
vi.mock("../Section", () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))
vi.mock("../utils/settingsHandlers", () => ({ updateSetting: mocks.updateSetting }))

describe("GeneralSettingsSection cost preference", () => {
	beforeEach(() => {
		mocks.updateSetting.mockReset()
		mocks.showCost = undefined
	})

	it("turns cost display on when enabled", () => {
		mocks.showCost = false
		render(<GeneralSettingsSection renderSectionHeader={() => null} />)

		fireEvent.click(screen.getByRole("checkbox", { name: "Show API cost" }))

		expect(mocks.updateSetting).toHaveBeenCalledWith("showCost", true)
	})

	it("defaults to enabled and turns cost display off", () => {
		render(<GeneralSettingsSection renderSectionHeader={() => null} />)

		const checkbox = screen.getByRole("checkbox", { name: "Show API cost" })
		expect(checkbox).toBeChecked()
		fireEvent.click(checkbox)

		expect(mocks.updateSetting).toHaveBeenCalledWith("showCost", false)
	})
})
