import { ClineMessage } from "@shared/ExtensionMessage"
import React, { useMemo, useState } from "react"
import { CloudTaskBadge } from "@/components/cloud/CloudTaskBadge"
import { EditableTaskTitle } from "@/components/common/EditableTaskTitle"
import { getModeSpecificFields } from "@/components/settings/utils/providerUtils"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useProviderUsageCostDisplay } from "@/hooks/useProviderUsageCostDisplay"
import { cn } from "@/lib/utils"
import { getEnvironmentColor } from "@/utils/environmentColors"
import DeleteTaskButton from "./buttons/DeleteTaskButton"
import NewTaskButton from "./buttons/NewTaskButton"
import RenameTaskButton from "./buttons/RenameTaskButton"
import { highlightText } from "./Highlights"

interface TaskHeaderProps {
	task: ClineMessage
	tokensIn: number
	tokensOut: number
	doesModelSupportPromptCache: boolean
	cacheWrites?: number
	cacheReads?: number
	totalCost: number
	lastApiReqTotalTokens?: number
	compactDisabled: boolean
	compactTask: () => Promise<boolean>
	onClose: () => void
	onSendMessage?: (command: string, files: string[], images: string[]) => void
}

const BUTTON_CLASS = "max-h-3 border-0 font-bold bg-transparent hover:opacity-100 text-foreground"

/**
 * Whether the header may show the task's cost. The user's `showCost`
 * preference is checked first. A cloud task is billed by the cloud service, so
 * its cost is shown only when the sandbox reported usage; the local provider's
 * cost display setting does not apply to it, and an unknown cloud charge must
 * not render as a confirmed $0.0000.
 */
export function isTaskCostAvailable(input: {
	showCost: boolean
	isCloudTask: boolean
	cloudUsageAvailable: boolean | undefined
	localCostAvailable: boolean
}): boolean {
	if (!input.showCost) {
		return false
	}
	if (input.isCloudTask) {
		return input.cloudUsageAvailable === true
	}
	return input.localCostAvailable
}

const TaskHeader: React.FC<TaskHeaderProps> = ({ task, totalCost, onClose }) => {
	const { apiConfiguration, currentTaskItem, mode, environment, currentCloudTask, showCost } = useExtensionState()
	const [isTitleEditing, setIsTitleEditing] = useState(false)
	React.useEffect(() => {
		setIsTitleEditing(false)
	}, [currentTaskItem?.id])

	const highlightedText = useMemo(() => highlightText(task.text, false), [task.text])

	// Simplified computed values
	const modeFields = getModeSpecificFields(apiConfiguration, mode)

	// Local providers report no cost; the openai-compatible provider can
	// report cost only when the user has supplied both prices. For every
	// other provider, the SDK is the source of truth for whether to render
	// per-task cost: any `metadata.usageCostDisplay` other than "show" —
	// "hide", or "subscription" for flat-rate providers like ClinePass and
	// ChatGPT Plus/Pro where the computed figure would be an API-rate
	// estimate rather than a real charge — suppresses the cost here. This
	// mirrors the CLI's `shouldShowCliUsageCost` consumer and removes the
	// previous extension-side hard-coded "openai-codex" check.
	const usageCostDisplay = useProviderUsageCostDisplay(modeFields.apiProvider)
	const isCostAvailable = isTaskCostAvailable({
		showCost: showCost !== false,
		isCloudTask: !!currentCloudTask,
		cloudUsageAvailable: currentTaskItem?.cloudUsageAvailable,
		localCostAvailable:
			!!(
				totalCost &&
				modeFields.apiProvider === "openai" &&
				modeFields.openAiModelInfo?.inputPrice &&
				modeFields.openAiModelInfo?.outputPrice
			) ||
			(modeFields.apiProvider !== "vscode-lm" &&
				modeFields.apiProvider !== "ollama" &&
				modeFields.apiProvider !== "lmstudio" &&
				usageCostDisplay === "show"),
	})

	// Event handlers
	const environmentBorderColor = getEnvironmentColor(environment, "border")

	return (
		<div className="py-2 px-4 flex flex-col gap-2">
			{/* Task Header */}
			<div
				className="relative overflow-hidden rounded-sm flex flex-col gap-1.5 z-10 pt-2 pb-2 px-2 hover:opacity-100 bg-(--vscode-toolbar-hoverBackground)/65 opacity-100 border-1"
				style={{
					borderColor: environmentBorderColor,
				}}>
				{/* Task Title */}
				<div className="flex justify-between items-start">
					<div className="flex flex-wrap gap-y-1 items-center grow min-w-0">
						<div className="select-none whitespace-nowrap overflow-hidden text-ellipsis grow basis-0 min-w-16">
							<EditableTaskTitle
								canRename={!currentCloudTask}
								className="w-full"
								customTitle={currentTaskItem?.customTitle}
								isEditing={isTitleEditing}
								key={`collapsed-title-${currentTaskItem?.id ?? task.ts}`}
								onEditingChange={setIsTitleEditing}
								showRenameButton={false}
								task={task.text ?? ""}
								taskId={currentTaskItem?.id}
								textClassName="ph-no-capture text-base whitespace-nowrap overflow-hidden text-ellipsis">
								<span className="ph-no-capture text-base">{highlightedText}</span>
							</EditableTaskTitle>
						</div>
						<div className="inline-flex flex-wrap gap-y-1 items-center justify-end select-none ml-auto min-w-0">
							{currentCloudTask && <CloudTaskBadge cloudTask={currentCloudTask} />}
							{isCostAvailable && (
								<div
									className="mx-1 px-1 py-0.25 rounded-full inline-flex shrink-0 text-badge-background bg-badge-foreground/80 items-center"
									id="price-tag">
									<span className="text-xs sm:text-sm">${totalCost?.toFixed(4)}</span>
								</div>
							)}
							<DeleteTaskButton
								className={BUTTON_CLASS}
								taskId={currentTaskItem?.id}
								taskSize={currentTaskItem?.size}
							/>
							{!currentCloudTask && (
								<RenameTaskButton
									className={BUTTON_CLASS}
									onClick={() => setIsTitleEditing(true)}
									taskId={currentTaskItem?.id}
								/>
							)}
							<NewTaskButton className={cn(BUTTON_CLASS, "shrink-0")} onClick={onClose} />
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

export default TaskHeader
