import type { ClineMessage, ClineSayTool, TurnState } from "@shared/ExtensionMessage"
import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ChatRowContent } from "./ChatRow"

const mocks = vi.hoisted(() => ({ backgroundEditEnabled: false, turnState: undefined as unknown }))

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({
		backgroundEditEnabled: mocks.backgroundEditEnabled,
		clineMessages: [],
		mcpServers: [],
		turnState: mocks.turnState,
		vscodeTerminalExecutionMode: "backgroundExec",
	}),
}))
vi.mock("@/components/common/CodeBlock", () => ({
	CODE_BLOCK_BG_COLOR: "",
	default: ({ source }: { source: string }) => <pre>{source}</pre>,
}))

const TS = 42
const streaming: TurnState = { phase: "streaming", seq: 1 }
const waiting: TurnState = { phase: "awaiting_approval", anchorTs: TS, seq: 2 }

const command: ClineMessage = { ts: TS, type: "ask", ask: "command", text: "rm important.txt" }
const fileTool = (tool: ClineSayTool["tool"]): ClineMessage => ({
	ts: TS,
	type: "ask",
	ask: "tool",
	text: JSON.stringify({ tool, path: "src/app.ts", content: "new contents" }),
})

function renderRow(message: ClineMessage, isExpanded = false) {
	const onToggleExpand = vi.fn()
	render(
		<ChatRowContent
			isExpanded={isExpanded}
			isLast={true}
			message={message}
			onSetQuote={vi.fn()}
			onToggleExpand={onToggleExpand}
		/>,
	)
	return onToggleExpand
}

describe.each([
	["command", command, "Executing a command ...", "Cline wants to execute this command:", /rm important\.txt/],
	["edit", fileTool("editedExistingFile"), "Editing a file ...", "Cline wants to edit this file:", /src\/app\.ts/],
	["new file", fileTool("newFileCreated"), "Creating a file ...", "Cline wants to create a new file:", /src\/app\.ts/],
])("%s row", (_name, message, title, approvalTitle, details) => {
	beforeEach(() => {
		mocks.turnState = streaming
		mocks.backgroundEditEnabled = false
	})

	it("hides the details until the title is clicked", () => {
		const onToggleExpand = renderRow(message)

		expect(screen.queryByText(details)).not.toBeInTheDocument()
		fireEvent.click(screen.getByText(title))
		expect(onToggleExpand).toHaveBeenCalledWith(TS)
	})

	it("shows the details when it is open", () => {
		renderRow(message, true)

		expect(screen.getByText(title)).toBeInTheDocument()
		expect(screen.getByText(details)).toBeInTheDocument()
	})

	it("is always open while it waits for approval", () => {
		mocks.turnState = waiting
		renderRow(message)

		expect(screen.getByText(approvalTitle)).toBeInTheDocument()
		expect(screen.getByText(details)).toBeInTheDocument()
		expect(screen.queryByText(title)).not.toBeInTheDocument()
	})
})

it("hides the file of a background edit in the same way", () => {
	mocks.turnState = streaming
	mocks.backgroundEditEnabled = true

	renderRow(fileTool("editedExistingFile"))
	expect(screen.queryByText("src/app.ts")).not.toBeInTheDocument()

	renderRow(fileTool("editedExistingFile"), true)
	expect(screen.getByText("src/app.ts")).toBeInTheDocument()
	mocks.backgroundEditEnabled = false
})

it("still names a file that is deleted", () => {
	mocks.turnState = streaming
	renderRow(fileTool("fileDeleted"))

	expect(screen.getByText(/src\/app\.ts/)).toBeInTheDocument()
})
