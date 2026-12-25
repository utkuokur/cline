import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import TaskHeader from "./TaskHeader"

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({
		apiConfiguration: {},
		currentCloudTask: undefined,
		currentTaskItem: { customTitle: "this-and-that", id: "task-1" },
		environment: "production",
		mode: "act",
		showCost: false,
	}),
}))

vi.mock("@/components/common/EditableTaskTitle", () => ({
	EditableTaskTitle: ({ customTitle }: { customTitle?: string }) => <div>{customTitle}</div>,
}))

vi.mock("@/hooks/useProviderUsageCostDisplay", () => ({ useProviderUsageCostDisplay: () => "show" }))
vi.mock("@/components/settings/utils/providerUtils", () => ({ getModeSpecificFields: () => ({}) }))
vi.mock("@/utils/environmentColors", () => ({ getEnvironmentColor: () => "transparent" }))
vi.mock("@/components/cloud/CloudTaskBadge", () => ({ CloudTaskBadge: () => null }))
vi.mock("./buttons/DeleteTaskButton", () => ({
	default: () => <button aria-label="Delete Task" type="button" />,
}))
vi.mock("./buttons/RenameTaskButton", () => ({
	default: () => <button aria-label="Rename task" type="button" />,
}))
vi.mock("./buttons/NewTaskButton", () => ({
	default: () => <button aria-label="Go Back" type="button" />,
}))

describe("TaskHeader minimal layout", () => {
	it("renders one title and three action buttons without details or copy controls", () => {
		const { container } = render(
			<TaskHeader
				compactDisabled={false}
				compactTask={async () => false}
				doesModelSupportPromptCache={false}
				onClose={vi.fn()}
				task={{ ts: 1, type: "say", say: "task", text: "Original prompt" }}
				tokensIn={0}
				tokensOut={0}
				totalCost={0}
			/>,
		)

		expect(screen.getByText("this-and-that")).toBeInTheDocument()
		expect(screen.queryByText("Original prompt")).not.toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Copy" })).not.toBeInTheDocument()
		expect(screen.queryByText(/context window/i)).not.toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Delete Task" })).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Rename task" })).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Go Back" })).toBeInTheDocument()
		expect(container.querySelectorAll("button")).toHaveLength(3)
	})
})
