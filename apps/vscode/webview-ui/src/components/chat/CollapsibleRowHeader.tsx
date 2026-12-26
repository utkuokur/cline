import { ChevronDownIcon, ChevronRightIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"

interface CollapsibleRowHeaderProps {
	icon?: ReactNode
	title?: ReactNode
	/** What a click shows or hides, for screen readers. */
	detailsName: string
	isExpanded: boolean
	onToggleExpand: () => void
}

/** Title of a chat row whose details stay hidden until it is clicked. */
export const CollapsibleRowHeader = ({ icon, title, detailsName, isExpanded, onToggleExpand }: CollapsibleRowHeaderProps) => (
	<div className="flex items-center gap-2.5 mb-3">
		<Button
			aria-expanded={isExpanded}
			aria-label={`${isExpanded ? "Hide" : "Show"} ${detailsName}`}
			className="flex items-center gap-2.5 text-left"
			onClick={onToggleExpand}
			size="icon"
			variant="icon">
			{isExpanded ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
			{icon}
			{title}
		</Button>
	</div>
)
