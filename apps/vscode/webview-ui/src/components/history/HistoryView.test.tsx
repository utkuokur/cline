import type { HistoryItem } from "@shared/HistoryItem"
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import type { FormEventHandler, ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import HistoryView from "./HistoryView"

const DAY = 24 * 60 * 60 * 1000

const mocks = vi.hoisted(() => ({
	taskHistory: [] as unknown[],
	getTaskHistory: vi.fn(),
	deleteTasksWithIds: vi.fn(async () => ({})),
	showTaskWithId: vi.fn(async () => ({})),
	updateTaskTitle: vi.fn(async () => ({})),
}))

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({ taskHistory: mocks.taskHistory, cloudSessionsEnabled: false, showCost: false }),
}))
vi.mock("@/hooks/useUsageCostVisibility", () => ({ useUsageCostVisibility: () => () => true }))
vi.mock("@/services/grpc-client", () => ({
	CloudServiceClient: {},
	TaskServiceClient: {
		getTaskHistory: mocks.getTaskHistory,
		deleteTasksWithIds: mocks.deleteTasksWithIds,
		showTaskWithId: mocks.showTaskWithId,
		updateTaskTitle: mocks.updateTaskTitle,
	},
}))
vi.mock("@vscode/webview-ui-toolkit/react", () => ({
	VSCodeTextField: ({ onInput, value }: { onInput: FormEventHandler; value: string }) => (
		<input aria-label="Search" onInput={onInput} readOnly value={value} />
	),
}))
// jsdom has no layout, so the real list would render no rows.
vi.mock("react-virtuoso", () => ({
	Virtuoso: ({ data, itemContent }: { data: HistoryItem[]; itemContent: (index: number, item: HistoryItem) => ReactNode }) => (
		<ul>
			{data.map((item, index) => (
				<li key={item.id}>{itemContent(index, item)}</li>
			))}
		</ul>
	),
}))

function chat(id: string, ts: number, customTitle = ""): HistoryItem {
	return { id, ts, task: `${id} prompt`, customTitle, tokensIn: 0, tokensOut: 0, totalCost: 0 } as HistoryItem
}

const titles = () => screen.getAllByRole("listitem").map((row) => within(row).getByText(/^chat-/).textContent)

async function renderList() {
	const result = render(<HistoryView scrollParent={document.body} />)
	await act(async () => {})
	return result
}

describe("HistoryView", () => {
	beforeEach(() => {
		const now = Date.now()
		mocks.taskHistory = [chat("chat-new", now), chat("chat-old", now - 30 * DAY), chat("chat-older", now - 60 * DAY)]
		mocks.getTaskHistory.mockReset()
		mocks.getTaskHistory.mockImplementation(async () => ({ tasks: mocks.taskHistory, hasMore: false }))
		mocks.deleteTasksWithIds.mockClear()
		mocks.showTaskWithId.mockClear()
	})

	it("lists all chats without date headings, checkboxes or bulk buttons", async () => {
		await renderList()

		expect(titles()).toEqual(["chat-new prompt", "chat-old prompt", "chat-older prompt"])
		expect(screen.queryByText(/^(today|older|recent|history)$/i)).not.toBeInTheDocument()
		expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: /select all|select none|delete all|view all|done/i })).not.toBeInTheDocument()
	})

	it("shows the chats of the extension state before the first answer arrives", () => {
		mocks.getTaskHistory.mockReturnValue(new Promise(() => {}))
		render(<HistoryView scrollParent={document.body} />)

		expect(titles()).toHaveLength(3)
	})

	it("opens a chat on click and deletes one with its trash button", async () => {
		await renderList()

		fireEvent.click(screen.getByText("chat-old prompt"))
		expect(mocks.showTaskWithId).toHaveBeenCalledWith(expect.objectContaining({ value: "chat-old" }))

		const row = screen.getAllByRole("listitem")[2]
		mocks.getTaskHistory.mockImplementation(async () => ({ tasks: mocks.taskHistory.slice(0, 2), hasMore: false }))
		fireEvent.click(within(row).getByRole("button", { name: "Delete" }))

		expect(mocks.deleteTasksWithIds).toHaveBeenCalledWith(expect.objectContaining({ value: ["chat-older"] }))
		await waitFor(() => expect(titles()).toEqual(["chat-new prompt", "chat-old prompt"]))
		expect(mocks.showTaskWithId).toHaveBeenCalledTimes(1)
	})

	it("renames with the pencil next to the trash and has no star", async () => {
		await renderList()
		const row = screen.getAllByRole("listitem")[1]
		const trash = within(row).getByRole("button", { name: "Delete" })
		const pencil = within(row).getByRole("button", { name: "Rename" })
		expect(trash.nextElementSibling).toBe(pencil)
		expect(screen.queryByRole("button", { name: /favorite/i })).not.toBeInTheDocument()

		fireEvent.click(pencil)
		const input = within(row).getByRole("textbox", { name: "Task title" })
		expect(input).toHaveValue("chat-old prompt")
		fireEvent.change(input, { target: { value: "chat-renamed" } })
		fireEvent.submit(input.closest("form") as HTMLFormElement)

		await waitFor(() => expect(titles()[1]).toBe("chat-renamed"))
		expect(mocks.updateTaskTitle).toHaveBeenCalledWith(expect.objectContaining({ taskId: "chat-old", title: "chat-renamed" }))
		expect(mocks.showTaskWithId).not.toHaveBeenCalled()
	})

	it("searches all pages, also when the first ones have no match", async () => {
		await renderList()
		mocks.getTaskHistory.mockImplementation(async ({ offset, searchQuery }) => {
			expect(searchQuery).toBe("needle")
			return { tasks: offset === 100 ? [chat("chat-needle", 1)] : [], hasMore: offset < 100 }
		})

		fireEvent.input(screen.getByLabelText("Search"), { target: { value: "needle" } })

		await waitFor(() => expect(titles()).toEqual(["chat-needle prompt"]))
	})

	it("reloads when a chat changes, but not on unrelated state updates", async () => {
		const { rerender } = await renderList()
		expect(mocks.getTaskHistory).toHaveBeenCalledTimes(1)

		mocks.taskHistory = [...mocks.taskHistory]
		rerender(<HistoryView key="same" scrollParent={document.body.parentElement as HTMLElement} />)
		await act(async () => {})
		const calls = mocks.getTaskHistory.mock.calls.length

		mocks.taskHistory = [chat("chat-new", Date.now(), "chat-renamed"), ...mocks.taskHistory.slice(1)]
		rerender(<HistoryView key="same" scrollParent={document.body} />)
		await waitFor(() => expect(titles()[0]).toBe("chat-renamed"))
		expect(mocks.getTaskHistory).toHaveBeenCalledTimes(calls + 1)
	})
})
