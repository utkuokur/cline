import { ArrowLeftIcon } from "lucide-react"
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
				onClick={(e) => {
					e.preventDefault()
					e.stopPropagation()
					onClick()
				}}
				size="icon"
				variant="icon">
				<ArrowLeftIcon />
			</Button>
		</span>
	)
}

export default NewTaskButton
