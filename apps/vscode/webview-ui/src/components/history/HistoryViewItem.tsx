import { formatRepoLabel } from "@shared/cloud/cloud-sessions"
import { HistoryItem } from "@shared/HistoryItem"
import { StringRequest } from "@shared/proto/cline/common"
import type { TaskItem } from "@shared/proto/cline/task"
import {
	ArrowDownIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	ArrowUpIcon,
	ChevronsDownUpIcon,
	ChevronsUpDownIcon,
	DownloadIcon,
	PencilIcon,
	TrashIcon,
} from "lucide-react"
import { memo, useCallback, useState } from "react"
import { CloudStatusPill } from "@/components/cloud/CloudStatusPill"
import { EditableTaskTitle } from "@/components/common/EditableTaskTitle"
import { Button } from "@/components/ui/button"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useUsageCostVisibility } from "@/hooks/useUsageCostVisibility"
import { TaskServiceClient } from "@/services/grpc-client"
import { formatLargeNumber, formatSize } from "@/utils/format"

type HistoryViewItemProps = {
	item: HistoryItem | TaskItem
	handleDeleteHistoryItem: (id: string) => void
	handleTaskTitleUpdate: (taskId: string, title: string) => void
}

const HistoryViewItem = ({ item, handleDeleteHistoryItem, handleTaskTitleUpdate }: HistoryViewItemProps) => {
	const [expanded, setExpanded] = useState(false)
	const [isEditingTitle, setIsEditingTitle] = useState(false)
	const { showCost } = useExtensionState()
	const isCostVisible = useUsageCostVisibility()

	const isCloud = item.executionTarget === "cloud"

	const handleShowTaskWithId = useCallback((id: string) => {
		TaskServiceClient.showTaskWithId(StringRequest.create({ value: id })).catch((error) =>
			console.error("Error showing task:", error),
		)
	}, [])

	const formatDate = useCallback((timestamp: number) => {
		const date = new Date(timestamp)
		const today = new Date()
		const isToday = today.toDateString() === date.toDateString()

		return date
			.toLocaleString(
				"en-US",
				isToday
					? {
							hour: "numeric",
							minute: "2-digit",
							hour12: true,
						}
					: {
							month: "long",
							day: "numeric",
							hour: "numeric",
							minute: "2-digit",
							hour12: true,
						},
			)
			.replace(", ", " ")
			.replace(" at", ",")
	}, [])

	return (
		<div className="history-item cursor-pointer flex group hover:bg-list-hover border-b border-accent/10">
			<div
				className="flex flex-col gap-2 py-2 px-3 relative flex-grow min-w-0"
				onClick={(e) => {
					e.stopPropagation()
					handleShowTaskWithId(item.id)
				}}>
				<div className="flex items-center gap-2">
					<EditableTaskTitle
						className="flex-1 min-w-0"
						customTitle={item.customTitle}
						isEditing={isEditingTitle}
						onEditingChange={setIsEditingTitle}
						onSaved={(title) => handleTaskTitleUpdate(item.id, title)}
						showRenameButton={false}
						task={item.task}
						taskId={item.id}
						textClassName="ph-no-capture line-clamp-1 break-words whitespace-pre-wrap"
					/>
					{item.isLegacy && (
						<span className="text-xs uppercase rounded px-1.5 py-0.5 bg-accent/20 text-description flex-shrink-0">
							Legacy
						</span>
					)}
					{isCloud && <CloudStatusPill status={item.cloudStatus} />}
					<div className="flex gap-2 flex-shrink-0">
						{!isCloud && (
							<Button
								aria-label="Rename"
								className="p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:text-link"
								onClick={(e) => {
									e.stopPropagation()
									setIsEditingTitle(true)
								}}
								variant="ghost">
								<span className="flex items-center gap-1 text-xs">
									<PencilIcon className="stroke-1" />
								</span>
							</Button>
						)}
						<Button
							aria-label="Delete"
							className="p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:text-link"
							onClick={(e) => {
								e.stopPropagation()
								handleDeleteHistoryItem(item.id)
							}}
							variant="ghost">
							<span className="flex items-center gap-1 text-xs">
								<TrashIcon className="stroke-1" />
							</span>
						</Button>
					</div>
				</div>

				<Button
					className="p-0"
					onClick={(e) => {
						e.stopPropagation()
						setExpanded(!expanded)
					}}
					variant="icon">
					<div className="flex items-center justify-between w-full">
						<div className="text-description text-xs uppercase">{formatDate(item.ts)}</div>
						<div className="self-end flex items-center text-xs">
							{!isCloud && showCost !== false && isCostVisible(item.apiProvider) && (
								<span className="text-description">${item.totalCost?.toFixed(4) ?? 0}</span>
							)}
							{expanded ? (
								<ChevronsDownUpIcon className="text-description" />
							) : (
								<ChevronsUpDownIcon className="text-description hidden opacity-0 group-hover:opacity-100 transition-opacity group-hover:block" />
							)}
						</div>
					</div>
				</Button>
				{expanded && (
					<Button
						className="m-0 text-xs cursor-pointer p-2 bg-accent/10 w-full rounded-xs"
						onClick={(e) => {
							e.stopPropagation()
							setExpanded(!expanded)
						}}
						variant="text">
						<div className="flex flex-col gap-1 w-full text-xs">
							<div className="flex items-center justify-between w-full">
								<div className="flex items-center gap-1 flex-wrap w-full">
									<div className="flex justify-between items-center w-full gap-1 text-xs">
										<span className="font-medium text-description">Tokens:</span>
										{isCloud && !item.cloudUsageAvailable ? (
											<span className="text-description">Not available</span>
										) : (
											<div className="flex items-center gap-1 text-description text-xs">
												<span className="flex items-center gap-1 text-description">
													<ArrowUpIcon className="text-description !size-1" />
													{formatLargeNumber(item.tokensIn || 0)}
												</span>
												<span className="flex items-center gap-1 text-description">
													<ArrowDownIcon className="text-description !size-1" />
													{formatLargeNumber(item.tokensOut || 0)}
												</span>
												{item.cacheWrites
													? item.cacheWrites > 0 && (
															<span className="flex items-center gap-1 text-description">
																<ArrowRightIcon className="text-description !size-1" />
																{formatLargeNumber(item.cacheWrites)}
															</span>
														)
													: null}
												{item.cacheReads
													? item.cacheReads > 0 && (
															<span className="flex items-center gap-1 text-description">
																<ArrowLeftIcon className="text-description !size-1" />
																{formatLargeNumber(item.cacheReads)}
															</span>
														)
													: null}
											</div>
										)}
									</div>

									{item.modelId && (
										<div className="flex justify-between items-center w-full gap-1 text-xs">
											<span className="font-medium text-description">Model:</span>
											<span className="text-description">{item.modelId}</span>
										</div>
									)}

									{isCloud && item.cloudRepoUrl && (
										<div className="flex justify-between items-center w-full gap-1 text-xs">
											<span className="font-medium text-description">Repository:</span>
											<span className="text-description truncate">
												{formatRepoLabel(item.cloudRepoUrl)}
												{item.cloudBranch ? ` @ ${item.cloudBranch}` : ""}
											</span>
										</div>
									)}

									{!isCloud && (
										<div className="flex justify-between items-center w-full gap-1 text-xs">
											<span className="font-medium text-description">Size:</span>
											<span className="items-center gap-2 flex text-description">
												{formatSize(item.size)}
												<Button
													aria-label="Export"
													className="m-0 p-0"
													onClick={(e) => {
														e.stopPropagation()
														TaskServiceClient.exportTaskWithId(
															StringRequest.create({ value: item.id }),
														).catch((err) => console.error("Failed to export task:", err))
													}}
													variant="ghost">
													<DownloadIcon />
												</Button>
											</span>
										</div>
									)}
								</div>
							</div>
						</div>
					</Button>
				)}
			</div>
		</div>
	)
}

export default memo(HistoryViewItem)
