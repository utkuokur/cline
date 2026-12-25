import { describe, expect, it } from "vitest"
import { isTaskCostAvailable, shouldShowTaskWorkingDirectoryBadge } from "./TaskHeader"

describe("TaskHeader cost badge", () => {
	it("hides all costs when the user disables cost display", () => {
		expect(
			isTaskCostAvailable({ showCost: false, isCloudTask: true, cloudUsageAvailable: true, localCostAvailable: true }),
		).toBe(false)
		expect(
			isTaskCostAvailable({
				showCost: false,
				isCloudTask: false,
				cloudUsageAvailable: undefined,
				localCostAvailable: true,
			}),
		).toBe(false)
	})

	it("hides the cost of a cloud task until the sandbox has reported usage", () => {
		// The local provider would show a cost, but nothing about a cloud task's
		// charge is known yet; $0.0000 would read as a confirmed zero.
		expect(
			isTaskCostAvailable({ showCost: true, isCloudTask: true, cloudUsageAvailable: undefined, localCostAvailable: true }),
		).toBe(false)
		expect(
			isTaskCostAvailable({ showCost: true, isCloudTask: true, cloudUsageAvailable: false, localCostAvailable: true }),
		).toBe(false)
	})

	it("shows a cloud task's cost once the sandbox has reported usage, whatever the local provider is", () => {
		expect(
			isTaskCostAvailable({ showCost: true, isCloudTask: true, cloudUsageAvailable: true, localCostAvailable: false }),
		).toBe(true)
	})

	it("leaves local tasks on the local provider's cost display", () => {
		expect(
			isTaskCostAvailable({ showCost: true, isCloudTask: false, cloudUsageAvailable: undefined, localCostAvailable: true }),
		).toBe(true)
		expect(
			isTaskCostAvailable({
				showCost: true,
				isCloudTask: false,
				cloudUsageAvailable: undefined,
				localCostAvailable: false,
			}),
		).toBe(false)
	})
})

describe("TaskHeader working-directory badge", () => {
	it("keeps the collapsed header free of the working-directory warning", () => {
		expect(shouldShowTaskWorkingDirectoryBadge({ isTaskExpanded: false, isCloudTask: false })).toBe(false)
	})

	it("preserves the warning in the expanded header for local tasks", () => {
		expect(shouldShowTaskWorkingDirectoryBadge({ isTaskExpanded: true, isCloudTask: false })).toBe(true)
	})

	it("uses the cloud badge rather than the local working-directory warning", () => {
		expect(shouldShowTaskWorkingDirectoryBadge({ isTaskExpanded: true, isCloudTask: true })).toBe(false)
	})
})
