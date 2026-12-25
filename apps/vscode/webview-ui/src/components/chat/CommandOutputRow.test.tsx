import type { ClineMessage } from "@shared/ExtensionMessage"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { CommandOutputContent, CommandOutputRow } from "./CommandOutputRow"

vi.mock("../common/CodeBlock", () => ({
	default: ({ source }: { source: string }) => <pre>{source}</pre>,
}))

describe("CommandOutputContent", () => {
	it("notifies when visible output changes", async () => {
		const onOutputChange = vi.fn()
		const { rerender } = render(
			<CommandOutputContent
				isContainerExpanded={true}
				isOutputFullyExpanded={false}
				onOutputChange={onOutputChange}
				onToggle={vi.fn()}
				output="first line"
			/>,
		)

		await waitFor(() => expect(onOutputChange).toHaveBeenCalledTimes(1))

		rerender(
			<CommandOutputContent
				isContainerExpanded={true}
				isOutputFullyExpanded={false}
				onOutputChange={onOutputChange}
				onToggle={vi.fn()}
				output={"first line\nsecond line"}
			/>,
		)

		await waitFor(() => expect(onOutputChange).toHaveBeenCalledTimes(2))
	})

	it("notifies when visible output expansion changes", async () => {
		const onOutputChange = vi.fn()
		const { rerender } = render(
			<CommandOutputContent
				isContainerExpanded={true}
				isOutputFullyExpanded={false}
				onOutputChange={onOutputChange}
				onToggle={vi.fn()}
				output={"1\n2\n3\n4\n5\n6"}
			/>,
		)

		await waitFor(() => expect(onOutputChange).toHaveBeenCalledTimes(1))

		rerender(
			<CommandOutputContent
				isContainerExpanded={true}
				isOutputFullyExpanded={true}
				onOutputChange={onOutputChange}
				onToggle={vi.fn()}
				output={"1\n2\n3\n4\n5\n6"}
			/>,
		)

		await waitFor(() => expect(onOutputChange).toHaveBeenCalledTimes(2))
	})

	it("does not notify while the container is collapsed", async () => {
		const onOutputChange = vi.fn()
		render(
			<CommandOutputContent
				isContainerExpanded={false}
				isOutputFullyExpanded={false}
				onOutputChange={onOutputChange}
				onToggle={vi.fn()}
				output="hidden"
			/>,
		)

		await act(async () => {})
		expect(onOutputChange).not.toHaveBeenCalled()
	})

	describe("CommandOutputRow", () => {
		const message: ClineMessage = { ts: 1, type: "ask", ask: "command", text: "echo secret" }
		const baseProps = {
			isOutputFullyExpanded: false,
			message,
			setIsOutputFullyExpanded: vi.fn(),
			title: <span>Cline wants to execute this command:</span>,
		}

		it("hides command text and output until the header is expanded", () => {
			const onToggleExpand = vi.fn()
			render(<CommandOutputRow {...baseProps} isExpanded={false} onToggleExpand={onToggleExpand} />)

			expect(screen.getByText("Cline wants to execute this command:")).toBeInTheDocument()
			expect(screen.queryByText(/echo secret/)).not.toBeInTheDocument()

			fireEvent.click(screen.getByRole("button", { name: "Show command details" }))
			expect(onToggleExpand).toHaveBeenCalledTimes(1)
		})

		it("shows command details after expansion", () => {
			render(<CommandOutputRow {...baseProps} isExpanded={true} onToggleExpand={vi.fn()} />)

			expect(screen.getByRole("button", { name: "Hide command details" })).toBeInTheDocument()
			expect(screen.getByText(/echo secret/)).toBeInTheDocument()
		})
	})
})
