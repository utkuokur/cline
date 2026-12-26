import { StringArrayRequest } from "@shared/proto/cline/common"
import { GetTaskHistoryRequest, TaskFavoriteRequest, TaskItem } from "@shared/proto/cline/task"
import { VSCodeTextField } from "@vscode/webview-ui-toolkit/react"
import Fuse, { FuseResult } from "fuse.js"
import { FunnelIcon } from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Virtuoso } from "react-virtuoso"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { useResolvedCloudStatuses } from "@/hooks/useResolvedCloudStatuses"
import { TaskServiceClient } from "@/services/grpc-client"
import HistoryViewItem from "./HistoryViewItem"

type HistoryViewProps = {
	/** The list scrolls together with the page around it. */
	scrollParent: HTMLElement
}

type SortOption = "newest" | "oldest" | "mostExpensive" | "mostTokens" | "mostRelevant"

const HISTORY_FILTERS = {
	newest: "Newest",
	oldest: "Oldest",
	mostExpensive: "Most Expensive",
	mostTokens: "Most Tokens",
	mostRelevant: "Most Relevant",
	workspaceOnly: "Workspace Only",
	favoritesOnly: "Favorites Only",
	cloudOnly: "Cloud Only",
}

const HISTORY_PAGE_SIZE = 50

const HistoryView = ({ scrollParent }: HistoryViewProps) => {
	const { taskHistory, cloudSessionsEnabled } = useExtensionState()
	const [searchQuery, setSearchQuery] = useState("")
	const [sortOption, setSortOption] = useState<SortOption>("newest")
	const [lastNonRelevantSort, setLastNonRelevantSort] = useState<SortOption | null>("newest")
	const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
	const [showCurrentWorkspaceOnly, setShowCurrentWorkspaceOnly] = useState(false)
	const [showCloudOnly, setShowCloudOnly] = useState(false)

	// Keep track of pending favorite toggle operations
	const [pendingFavoriteToggles, setPendingFavoriteToggles] = useState<Record<string, boolean>>({})

	// Load filtered task history with gRPC. The extension state already holds the newest chats: show them until then.
	const [tasks, setTasks] = useState<TaskItem[]>(() =>
		taskHistory.slice(0, HISTORY_PAGE_SIZE).map((item) => TaskItem.fromJSON(item)),
	)
	const resolvedCloudStatuses = useResolvedCloudStatuses(tasks)
	const tasksWithResolvedCloudStatuses = useMemo(
		() =>
			tasks.map((task) => {
				const cloudStatus = resolvedCloudStatuses.get(task.id)
				return cloudStatus ? { ...task, cloudStatus } : task
			}),
		[resolvedCloudStatuses, tasks],
	)
	const [hasMoreTasks, setHasMoreTasks] = useState(false)
	const [nextHistoryOffset, setNextHistoryOffset] = useState(0)
	const [isLoadingHistory, setIsLoadingHistory] = useState(false)
	const isLoadingHistoryRef = useRef(false)
	const historyRequestIdRef = useRef(0)

	// Load and refresh task history
	const loadTaskHistory = useCallback(
		async (offset = 0) => {
			if (offset > 0 && isLoadingHistoryRef.current) {
				return
			}

			const requestId = ++historyRequestIdRef.current
			isLoadingHistoryRef.current = true
			setIsLoadingHistory(true)
			try {
				const startedAt = performance.now()
				const response = await TaskServiceClient.getTaskHistory(
					GetTaskHistoryRequest.create({
						favoritesOnly: showFavoritesOnly,
						searchQuery: searchQuery || undefined,
						sortBy: sortOption,
						currentWorkspaceOnly: showCurrentWorkspaceOnly,
						cloudOnly: showCloudOnly,
						limit: HISTORY_PAGE_SIZE,
						offset,
					}),
				)
				console.log(
					`[HistoryPerf] getTaskHistory offset=${offset} tasks=${response.tasks?.length ?? 0} hasMore=${response.hasMore} took ${Math.round(performance.now() - startedAt)}ms`,
				)
				if (requestId !== historyRequestIdRef.current) {
					return
				}
				const pageTasks = response.tasks || []
				setTasks((currentTasks) => {
					if (offset === 0) {
						return pageTasks
					}

					const mergedTasks = new Map(currentTasks.map((task) => [task.id, task]))
					for (const task of pageTasks) {
						mergedTasks.set(task.id, task)
					}
					return Array.from(mergedTasks.values())
				})
				setHasMoreTasks(response.hasMore)
				setNextHistoryOffset(offset + HISTORY_PAGE_SIZE)
			} catch (error) {
				console.error("Error loading task history:", error)
			} finally {
				if (requestId === historyRequestIdRef.current) {
					isLoadingHistoryRef.current = false
					setIsLoadingHistory(false)
				}
			}
		},
		[showFavoritesOnly, showCurrentWorkspaceOnly, showCloudOnly, searchQuery, sortOption],
	)

	const loadMoreTaskHistory = useCallback(() => {
		if (!hasMoreTasks || isLoadingHistory) {
			return
		}
		loadTaskHistory(nextHistoryOffset)
	}, [hasMoreTasks, isLoadingHistory, loadTaskHistory, nextHistoryOffset])

	// Load when filters change, and again when a chat was added, renamed, starred or deleted elsewhere
	const historyVersion = taskHistory.map((item) => [item.id, item.ts, item.customTitle, item.isFavorited].join()).join("\n")
	useEffect(() => {
		loadTaskHistory(0)
	}, [loadTaskHistory, historyVersion])

	// Searches and filters are applied to one page at a time, so go through all pages: the first may have no match.
	const isFiltering = !!searchQuery || showFavoritesOnly || showCurrentWorkspaceOnly
	useEffect(() => {
		if (isFiltering) {
			loadMoreTaskHistory()
		}
	}, [isFiltering, loadMoreTaskHistory])

	const handleTaskTitleUpdate = useCallback((taskId: string, title: string) => {
		setTasks((currentTasks) => currentTasks.map((task) => (task.id === taskId ? { ...task, customTitle: title } : task)))
	}, [])

	const toggleFavorite = useCallback(
		async (taskId: string, currentValue: boolean) => {
			const nextValue = !currentValue

			// Optimistic UI update
			setPendingFavoriteToggles((prev) => ({ ...prev, [taskId]: nextValue }))

			try {
				await TaskServiceClient.toggleTaskFavorite(
					TaskFavoriteRequest.create({
						taskId,
						isFavorited: nextValue,
					}),
				)

				setTasks((currentTasks) =>
					currentTasks.map((task) => (task.id === taskId ? { ...task, isFavorited: nextValue } : task)),
				)

				// Refresh if either filter is active to ensure proper combined filtering
				if (showFavoritesOnly || showCurrentWorkspaceOnly) {
					await loadTaskHistory(0)
				}
			} catch (err) {
				console.error(`[FAVORITE_TOGGLE_UI] Error for task ${taskId}:`, err)
				// Revert optimistic update
				setPendingFavoriteToggles((prev) => {
					const updated = { ...prev }
					delete updated[taskId]
					return updated
				})
			} finally {
				// Clean up pending state after 1 second
				setTimeout(() => {
					setPendingFavoriteToggles((prev) => {
						const updated = { ...prev }
						delete updated[taskId]
						return updated
					})
				}, 1000)
			}
		},
		[showFavoritesOnly, showCurrentWorkspaceOnly, loadTaskHistory],
	)

	useEffect(() => {
		if (searchQuery && sortOption !== "mostRelevant" && !lastNonRelevantSort) {
			setLastNonRelevantSort(sortOption)
			setSortOption("mostRelevant")
		} else if (!searchQuery && sortOption === "mostRelevant" && lastNonRelevantSort) {
			setSortOption(lastNonRelevantSort)
			setLastNonRelevantSort(null)
		}
	}, [searchQuery, sortOption, lastNonRelevantSort])

	const handleDeleteHistoryItem = useCallback(
		(id: string) => {
			TaskServiceClient.deleteTasksWithIds(StringArrayRequest.create({ value: [id] }))
				.then(() => loadTaskHistory(0))
				.catch((error) => console.error("Error deleting task:", error))
		},
		[loadTaskHistory],
	)

	const fuse = useMemo(() => {
		return new Fuse(tasksWithResolvedCloudStatuses, {
			keys: ["task", "customTitle"],
			threshold: 0.6,
			shouldSort: true,
			isCaseSensitive: false,
			// Match anywhere in the task text. With location-based scoring, a
			// match more than ~60 characters into the title scores above the
			// threshold and the task silently vanishes from search results
			// (e.g. searching "aqueducts" in "Write a detailed 800-word essay
			// about the history of the Roman aqueducts...").
			ignoreLocation: true,
			includeMatches: true,
			minMatchCharLength: 1,
		})
	}, [tasksWithResolvedCloudStatuses])

	const taskHistorySearchResults = useMemo(() => {
		const results = searchQuery
			? fuse
					.search(searchQuery)
					?.filter(({ matches }) => matches && matches.length)
					.map(({ item }) => item)
			: tasksWithResolvedCloudStatuses

		results.sort((a, b) => {
			switch (sortOption) {
				case "oldest":
					return a.ts - b.ts
				case "mostExpensive":
					return (b.totalCost || 0) - (a.totalCost || 0)
				case "mostTokens":
					return (
						(b.tokensIn || 0) +
						(b.tokensOut || 0) +
						(b.cacheWrites || 0) +
						(b.cacheReads || 0) -
						((a.tokensIn || 0) + (a.tokensOut || 0) + (a.cacheWrites || 0) + (a.cacheReads || 0))
					)
				case "mostRelevant":
					// NOTE: you must never sort directly on object since it will cause members to be reordered
					return searchQuery ? 0 : b.ts - a.ts // Keep fuse order if searching, otherwise sort by newest
				case "newest":
				default:
					return b.ts - a.ts
			}
		})

		return results
	}, [tasks, searchQuery, fuse, sortOption])

	return (
		<div className="shrink-0 w-full">
			{/* FILTERS */}
			<div className="sticky top-0 z-10 flex flex-col gap-3 px-3 pb-2 bg-sidebar-background">
				{/* REPLACE VSCODE RADIO GROUP */}
				<div className="flex justify-between items-center">
					{/* SEARCH BOX */}
					<VSCodeTextField
						className="w-full"
						onInput={(e) => {
							const newValue = (e.target as HTMLInputElement)?.value
							setSearchQuery(newValue)
							if (newValue && !searchQuery && sortOption !== "mostRelevant") {
								setLastNonRelevantSort(sortOption)
								setSortOption("mostRelevant")
							}
						}}
						placeholder="Fuzzy search history..."
						value={searchQuery}>
						<div className="codicon codicon-search opacity-80 mt-0.5 !text-sm" slot="start" />
						{searchQuery && (
							<div
								aria-label="Clear search"
								className="input-icon-button codicon codicon-close flex justify-center items-center h-full"
								onClick={() => setSearchQuery("")}
								slot="end"
							/>
						)}
					</VSCodeTextField>
					<Select
						onValueChange={(value) => {
							// Handle sort options
							if (
								value === "newest" ||
								value === "oldest" ||
								value === "mostExpensive" ||
								value === "mostTokens" ||
								value === "mostRelevant"
							) {
								if (value === "mostRelevant" && !searchQuery) {
									// Don't allow selecting mostRelevant without a search query
									return
								}
								setSortOption(value as SortOption)
								if (value !== "mostRelevant") {
									setLastNonRelevantSort(value as SortOption)
								}
							}
							// Handle filter toggles
							else if (value === "workspaceOnly") {
								setShowCurrentWorkspaceOnly(!showCurrentWorkspaceOnly)
							} else if (value === "favoritesOnly") {
								setShowFavoritesOnly(!showFavoritesOnly)
							} else if (value === "cloudOnly") {
								setShowCloudOnly(!showCloudOnly)
							}
						}}
						value={sortOption}>
						<SelectTrigger className="border-0 cursor-pointer" showIcon={false}>
							<FunnelIcon className="!size-2 text-foreground" />
						</SelectTrigger>
						<SelectContent position="popper">
							{Object.entries(HISTORY_FILTERS).map(([key, value]) => {
								const isSortOption = ["newest", "oldest", "mostExpensive", "mostTokens", "mostRelevant"].includes(
									key,
								)
								const isFilterOption = ["workspaceOnly", "favoritesOnly", "cloudOnly"].includes(key)
								if (key === "cloudOnly" && !cloudSessionsEnabled) {
									return null
								}
								const isSelected = isSortOption
									? sortOption === key
									: key === "workspaceOnly"
										? showCurrentWorkspaceOnly
										: key === "favoritesOnly"
											? showFavoritesOnly
											: key === "cloudOnly"
												? showCloudOnly
												: false
								const isDisabled = key === "mostRelevant" && !searchQuery

								return (
									<SelectItem
										className={isSelected ? "bg-button-background/30" : ""}
										disabled={isDisabled}
										key={key}
										value={key}>
										<span className="flex items-center gap-2">
											{isFilterOption && (
												<span
													className={`codicon ${
														key === "workspaceOnly"
															? "codicon-folder"
															: key === "cloudOnly"
																? "codicon-cloud"
																: "codicon-star-full"
													} ${isSelected ? "text-button-background" : ""}`}
												/>
											)}
											{value}
										</span>
									</SelectItem>
								)
							})}
						</SelectContent>
					</Select>
				</div>
			</div>

			{/* HISTORY ITEMS */}
			<Virtuoso
				components={{
					Footer: () =>
						hasMoreTasks ? (
							<div className="px-4 py-3 text-center text-xs text-description">
								{isLoadingHistory ? "Loading..." : ""}
							</div>
						) : null,
				}}
				computeItemKey={(_, item) => item.id}
				customScrollParent={scrollParent}
				data={taskHistorySearchResults}
				endReached={loadMoreTaskHistory}
				itemContent={(_, item) => (
					// The gap is padding, because the list cannot measure margins.
					<div className="pb-1">
						<HistoryViewItem
							handleDeleteHistoryItem={handleDeleteHistoryItem}
							handleTaskTitleUpdate={handleTaskTitleUpdate}
							item={item}
							pendingFavoriteToggles={pendingFavoriteToggles}
							toggleFavorite={toggleFavorite}
						/>
					</div>
				)}
			/>
		</div>
	)
}

// https://gist.github.com/evenfrost/1ba123656ded32fb7a0cd4651efd4db0
export const highlight = (fuseSearchResult: FuseResult<any>[], highlightClassName = "history-item-highlight") => {
	const set = (obj: Record<string, any>, path: string, value: any) => {
		const pathValue = path.split(".")
		let i: number

		for (i = 0; i < pathValue.length - 1; i++) {
			obj = obj[pathValue[i]] as Record<string, any>
		}

		obj[pathValue[i]] = value
	}

	// Function to merge overlapping regions
	const mergeRegions = (regions: [number, number][]): [number, number][] => {
		if (regions.length === 0) {
			return regions
		}

		// Sort regions by start index
		regions.sort((a, b) => a[0] - b[0])

		const merged: [number, number][] = [regions[0]]

		for (let i = 1; i < regions.length; i++) {
			const last = merged[merged.length - 1]
			const current = regions[i]

			if (current[0] <= last[1] + 1) {
				// Overlapping or adjacent regions
				last[1] = Math.max(last[1], current[1])
			} else {
				merged.push(current)
			}
		}

		return merged
	}

	const generateHighlightedText = (inputText: string, regions: [number, number][] = []) => {
		if (regions.length === 0) {
			return inputText
		}

		// Sort and merge overlapping regions
		const mergedRegions = mergeRegions(regions)

		let content = ""
		let nextUnhighlightedRegionStartingIndex = 0

		mergedRegions.forEach((region) => {
			const start = region[0]
			const end = region[1]
			const lastRegionNextIndex = end + 1

			content += [
				inputText.substring(nextUnhighlightedRegionStartingIndex, start),
				`<span class="${highlightClassName}">`,
				inputText.substring(start, lastRegionNextIndex),
				"</span>",
			].join("")

			nextUnhighlightedRegionStartingIndex = lastRegionNextIndex
		})

		content += inputText.substring(nextUnhighlightedRegionStartingIndex)

		return content
	}

	return fuseSearchResult
		.filter(({ matches }) => matches && matches.length)
		.map(({ item, matches }) => {
			const highlightedItem = { ...item }

			matches?.forEach((match) => {
				if (match.key && typeof match.value === "string" && match.indices) {
					// Merge overlapping regions before generating highlighted text
					const mergedIndices = mergeRegions([...match.indices])
					set(highlightedItem, match.key, generateHighlightedText(match.value, mergedIndices))
				}
			})

			return highlightedItem
		})
}

export default memo(HistoryView)
