import { fireEvent, render, screen } from "@testing-library/react"
import type { PropsWithChildren } from "react"
import { describe, expect, it, vi } from "vitest"
import NewTaskButton from "./NewTaskButton"
import RenameTaskButton from "./RenameTaskButton"

vi.mock("@/components/ui/tooltip", () => ({
	Tooltip: ({ children }: PropsWithChildren) => <>{children}</>,
	TooltipContent: ({ children }: PropsWithChildren) => <>{children}</>,
	TooltipTrigger: ({ children }: PropsWithChildren) => <>{children}</>,
}))

describe("TaskHeader action buttons", () => {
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
