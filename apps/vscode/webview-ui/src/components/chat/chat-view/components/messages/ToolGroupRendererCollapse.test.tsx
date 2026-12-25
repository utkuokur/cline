import type { ClineMessage } from "@shared/ExtensionMessage"
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { ToolGroupRenderer } from "./ToolGroupRenderer"

vi.mock("@/services/grpc-client", () => ({
	FileServiceClient: {
		openFile: vi.fn(),
		openFileRelativePath: vi.fn(),
	},
}))

const readToolMessage = (ts: number, path: string): ClineMessage => ({
	ts,
	type: "say",
	say: "tool",
	text: JSON.stringify({ tool: "readFile", path }),
})

describe("ToolGroupRenderer collapsed reads", () => {
	it("hides grouped read paths until the group header is clicked", () => {
		const messages = [readToolMessage(1, "src/a.ts"), readToolMessage(2, "src/b.ts")]
		render(<ToolGroupRenderer allMessages={messages} isLastGroup={false} messages={messages} />)

		expect(screen.getByText("Reading files ...")).toBeInTheDocument()
		expect(screen.queryByText(/src\/a\.ts/)).not.toBeInTheDocument()
		expect(screen.queryByText(/src\/b\.ts/)).not.toBeInTheDocument()

		fireEvent.click(screen.getByRole("button", { name: "Show tool details" }))

		expect(screen.getByText(/src\/a\.ts/)).toBeInTheDocument()
		expect(screen.getByText(/src\/b\.ts/)).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Hide tool details" })).toBeInTheDocument()
	})
})
