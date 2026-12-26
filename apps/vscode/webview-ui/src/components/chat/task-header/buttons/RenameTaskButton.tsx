import { PencilIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const RenameTaskButton: React.FC<{
	taskId?: string
	className?: string
	onClick: () => void
}> = ({ taskId, className, onClick }) => (
	<span className={cn("flex items-center", className)}>
		<Button
			aria-label="Rename task"
			disabled={!taskId}
			onClick={(event) => {
				event.preventDefault()
				event.stopPropagation()
				onClick()
			}}
			size="xs"
			variant="icon">
			<PencilIcon />
		</Button>
	</span>
)

RenameTaskButton.displayName = "RenameTaskButton"

export default RenameTaskButton
