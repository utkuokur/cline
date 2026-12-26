import { Undo2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const NewTaskButton: React.FC<{
	onClick: () => void
	className?: string
}> = ({ className, onClick }) => {
	return (
		<span className={cn("flex items-center", className)}>
			<Button
				aria-label="Go Back"
				className="hover:text-link hover:opacity-100 [&_svg]:size-3"
				onClick={(e) => {
					e.preventDefault()
					e.stopPropagation()
					onClick()
				}}
				size="icon"
				variant="icon">
				<Undo2Icon />
			</Button>
		</span>
	)
}

export default NewTaskButton
