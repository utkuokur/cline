import { StringArrayRequest } from "@shared/proto/cline/common"
import { TrashIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TaskServiceClient } from "@/services/grpc-client"

const DeleteTaskButton: React.FC<{
	taskId?: string
	className?: string
}> = ({ taskId, className }) => (
	<span className={cn("flex items-center", className)}>
		<Button
			aria-label="Delete Task"
			className="hover:text-link hover:opacity-100"
			disabled={!taskId}
			onClick={(e) => {
				e.preventDefault()
				e.stopPropagation()
				taskId && TaskServiceClient.deleteTasksWithIds(StringArrayRequest.create({ value: [taskId] }))
			}}
			size="xs"
			variant="icon">
			<TrashIcon />
		</Button>
	</span>
)
DeleteTaskButton.displayName = "DeleteTaskButton"

export default DeleteTaskButton
