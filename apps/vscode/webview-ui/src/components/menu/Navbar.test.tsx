import { fireEvent, render, screen } from "@testing-library/react"
import type { ButtonHTMLAttributes, PropsWithChildren } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { Navbar } from "./Navbar"

const navigateToChat = vi.fn()
const navigateToSettings = vi.fn()
const mocks = vi.hoisted(() => ({ showCustomizeButton: true }))

vi.mock("../../context/ExtensionStateContext", () => ({
	useExtensionState: () => ({
		navigateToChat,
		navigateToMarketplace: vi.fn(),
		navigateToSettings,
		showCustomizeButton: mocks.showCustomizeButton,
	}),
}))

vi.mock("@/components/ui/button", () => ({
	Button: ({ children, ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) => (
		<button {...props}>{children}</button>
	),
}))

vi.mock("@/components/ui/tooltip", () => ({
	Tooltip: ({ children }: PropsWithChildren) => <>{children}</>,
	TooltipContent: ({ children }: PropsWithChildren) => <>{children}</>,
	TooltipTrigger: ({ children }: PropsWithChildren) => <>{children}</>,
}))

describe("Navbar", () => {
	beforeEach(() => {
		navigateToChat.mockClear()
		navigateToSettings.mockClear()
	})

	it("shows the Cline title and controls without New Task or Plan/Act buttons", () => {
		render(<Navbar />)

		expect(screen.getByText("Cline")).toBeInTheDocument()
		expect(document.getElementById("cline-top-controls")).toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "New Task" })).not.toBeInTheDocument()
		expect(screen.queryByTestId("mode-switch")).not.toBeInTheDocument()
	})

	it("hides Customize when it is switched off", () => {
		const { unmount } = render(<Navbar />)
		expect(screen.getByRole("button", { name: "Customize" })).toBeInTheDocument()
		unmount()

		mocks.showCustomizeButton = false
		render(<Navbar />)
		mocks.showCustomizeButton = true
		expect(screen.queryByRole("button", { name: "Customize" })).not.toBeInTheDocument()
	})

	it("keeps the existing settings navigation action", () => {
		render(<Navbar />)

		fireEvent.click(screen.getByRole("button", { name: "Settings" }))

		expect(navigateToSettings).toHaveBeenCalledTimes(1)
	})
})
