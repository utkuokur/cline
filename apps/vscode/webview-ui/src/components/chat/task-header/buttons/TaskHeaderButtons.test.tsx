import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import DeleteTaskButton from "./DeleteTaskButton"
import NewTaskButton from "./NewTaskButton"
import RenameTaskButton from "./RenameTaskButton"

vi.mock("@/services/grpc-client", () => ({ TaskServiceClient: { deleteTasksWithIds: vi.fn() } }))

describe("TaskHeader action buttons", () => {
	it("shows no hover labels", () => {
		render(
			<>
				<DeleteTaskButton taskId="task-1" />
				<RenameTaskButton onClick={vi.fn()} taskId="task-1" />
				<NewTaskButton onClick={vi.fn()} />
			</>,
		)

		for (const button of screen.getAllByRole("button")) {
			expect(button).not.toHaveAttribute("title")
			fireEvent.pointerMove(button)
			fireEvent.focus(button)
		}
		expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
	})

	it("opens title editing from the external rename button", () => {
		const onClick = vi.fn()
		render(<RenameTaskButton onClick={onClick} taskId="task-1" />)

		fireEvent.click(screen.getByRole("button", { name: "Rename task" }))

		expect(onClick).toHaveBeenCalledTimes(1)
	})

	it("uses Go Back for the task close action", () => {
		const onClick = vi.fn()
		render(<NewTaskButton onClick={onClick} />)

		fireEvent.click(screen.getByRole("button", { name: "Go Back" }))

		expect(onClick).toHaveBeenCalledTimes(1)
	})
})
