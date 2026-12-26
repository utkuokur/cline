import { PlanActMode } from "@shared/proto/cline/state"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StateServiceClient, UiServiceClient } from "@/services/grpc-client"
import ChatTextArea, { getShortModelName } from "./ChatTextArea"

const mocks = vi.hoisted(() => ({
	supportsImages: true as boolean | undefined,
	selectedProvider: "anthropic",
	mode: "act" as "act" | "plan",
	navigateToChat: vi.fn(),
	navigateToSettingsModelPicker: vi.fn(),
	cloudState: {} as Record<string, unknown>,
	showNavbar: true,
	buttons: {} as Record<string, boolean>,
	clickTitleBarControl: (_control: string) => {},
}))

vi.mock("@/context/ExtensionStateContext", () => ({
	useExtensionState: () => ({
		mode: mocks.mode,
		apiConfiguration: {},
		platform: "darwin",
		localWorkflowToggles: {},
		globalWorkflowToggles: {},
		remoteWorkflowToggles: {},
		remoteConfigSettings: undefined,
		navigateToChat: mocks.navigateToChat,
		navigateToSettingsModelPicker: mocks.navigateToSettingsModelPicker,
		mcpServers: [],
		showModelButton: true,
		showAddContextButton: true,
		showMcpServersButton: true,
		showRulesButton: true,
		...mocks.buttons,
		...mocks.cloudState,
	}),
}))

vi.mock("@/context/PlatformContext", () => ({
	useShowNavbar: () => mocks.showNavbar,
}))

vi.mock("@/hooks/useNormalizedApiConfiguration", () => ({
	useNormalizedApiConfiguration: () => ({
		selectedProvider: mocks.selectedProvider,
		selectedModelId: "text-only-model",
		selectedModelInfo: { supportsImages: mocks.supportsImages },
	}),
}))

vi.mock("@/services/grpc-client", () => ({
	FileServiceClient: {
		searchCommits: vi.fn(async () => ({ commits: [] })),
		searchFiles: vi.fn(async () => ({ results: [] })),
		getRelativePaths: vi.fn(async () => ({ paths: [] })),
		openImage: vi.fn(async () => ({})),
		openFile: vi.fn(async () => ({})),
	},
	StateServiceClient: {
		togglePlanActModeProto: vi.fn(async () => ({})),
		updateSettings: vi.fn(async () => ({})),
	},
	UiServiceClient: {
		setModelLabel: vi.fn(async () => ({})),
		subscribeToComposerControlClicked: vi.fn((_request, { onResponse }) => {
			mocks.clickTitleBarControl = (value) => onResponse({ value })
			return () => {}
		}),
	},
}))

type MenuProps = { isVisible: boolean; showButton: boolean }
// A function declaration, so that it exists when the hoisted vi.mock factories run.
function menuMock(testId: string) {
	return (props: MenuProps) => <div data-button={props.showButton} data-open={props.isVisible} data-testid={testId} />
}
vi.mock("../cline-rules/ClineRulesToggleModal", () => ({ default: menuMock("rules-toggle") }))
vi.mock("./ServersToggleModal", () => ({ default: menuMock("mcp-toggle") }))

const PNG_DATA_URL = "data:image/png;base64,iVBORw0KGgo="

function renderTextArea(selectedImages: string[] = [], shouldDisableFilesAndImages = false) {
	const setSelectedImages = vi.fn()
	const onSelectFilesAndImages = vi.fn()
	const setInputValue = vi.fn()
	render(
		<>
			{mocks.showNavbar && <div id="cline-top-controls" />}
			<ChatTextArea
				activeQuote={null}
				inputValue=""
				onSelectFilesAndImages={onSelectFilesAndImages}
				onSend={vi.fn()}
				placeholderText="Type a message"
				selectedFiles={[]}
				selectedImages={selectedImages}
				sendingDisabled={false}
				setInputValue={setInputValue}
				setSelectedFiles={vi.fn()}
				setSelectedImages={setSelectedImages}
				shouldDisableFilesAndImages={shouldDisableFilesAndImages}
			/>
		</>,
	)
	return { textarea: screen.getByPlaceholderText("Type a message"), setSelectedImages, onSelectFilesAndImages, setInputValue }
}

function pasteImage(target: HTMLElement) {
	const file = new File(["png"], "screenshot.png", { type: "image/png" })
	return fireEvent.paste(target, {
		clipboardData: {
			items: [{ kind: "file", type: "image/png", getAsFile: () => file }],
			getData: () => "",
		},
	})
}

describe("ChatTextArea model label", () => {
	beforeEach(() => {
		mocks.cloudState = {}
		mocks.mode = "act"
		mocks.selectedProvider = "anthropic"
		mocks.navigateToSettingsModelPicker.mockReset()
		StateServiceClient.updateSettings.mockReset()
	})

	it("opens Local Models when the model runs on Ollama or LM Studio", () => {
		mocks.selectedProvider = "lmstudio"
		renderTextArea()
		fireEvent.click(screen.getByTitle("Open Local Models"))
		expect(mocks.navigateToSettingsModelPicker).toHaveBeenCalledWith({ targetSection: "local-models" })
	})

	it("shows the local provider, model, and local-only controls for a local task", () => {
		const { textarea } = renderTextArea()
		expect(screen.getByTitle("Open API Settings")).toHaveTextContent("anthropic:text-only-model")
		expect(screen.getByTestId("context-button")).toBeInTheDocument()
		expect(screen.getByTestId("mcp-toggle")).toBeInTheDocument()
		expect(screen.getByTestId("rules-toggle")).toBeInTheDocument()
		expect(screen.getByText(/Type @ for context/)).toBeInTheDocument()
		fireEvent.change(textarea, { target: { value: "@", selectionStart: 1 } })
		expect(screen.getByText("Problems")).toBeInTheDocument()
	})

	it.each([
		["a new task targets Cloud", { cloudSessionsEnabled: true, cloudTaskTarget: { target: "cloud" } }],
		["a cloud task is shown", { currentCloudTask: { sessionId: "ses-1", status: "running" } }],
	])("shows the cloud model and hides local-only controls when %s", (_case, cloudState) => {
		mocks.cloudState = { ...cloudState, cloudModelId: "anthropic/claude-sonnet-4.5" }
		const { textarea } = renderTextArea()
		expect(screen.getByTitle("Open API Settings")).toHaveTextContent("cline:anthropic/claude-sonnet-4.5")
		expect(screen.queryByTestId("mode-switch")).not.toBeInTheDocument()
		expect(screen.queryByTestId("context-button")).not.toBeInTheDocument()
		expect(screen.queryByTestId("mcp-toggle")).not.toBeInTheDocument()
		expect(screen.queryByTestId("rules-toggle")).not.toBeInTheDocument()
		expect(screen.getByTestId("files-button")).toBeInTheDocument()
		expect(screen.queryByText(/Type @ for context/)).not.toBeInTheDocument()
		fireEvent.change(textarea, { target: { value: "@", selectionStart: 1 } })
		expect(screen.queryByText("Problems")).not.toBeInTheDocument()
	})

	it("hides the buttons that are switched off in General settings", () => {
		mocks.buttons = {
			showModelButton: false,
			showAddContextButton: false,
			showMcpServersButton: false,
			showRulesButton: false,
		}
		renderTextArea()
		mocks.buttons = {}

		expect(screen.queryByTitle("Open API Settings")).not.toBeInTheDocument()
		expect(screen.queryByTestId("context-button")).not.toBeInTheDocument()
		expect(screen.getByTestId("mcp-toggle")).toHaveAttribute("data-button", "false")
		expect(screen.getByTestId("rules-toggle")).toHaveAttribute("data-button", "false")
		expect(screen.getByTestId("files-button")).toBeInTheDocument()
	})

	it("defaults to Act when the stored mode is Plan", () => {
		mocks.mode = "plan"
		renderTextArea()

		expect(StateServiceClient.updateSettings).toHaveBeenCalledWith(expect.objectContaining({ mode: PlanActMode.ACT }))
	})
})

describe("ChatTextArea controls in the VS Code title bar", () => {
	beforeEach(() => {
		mocks.showNavbar = false
		mocks.selectedProvider = "openai"
		mocks.navigateToChat.mockReset()
		vi.mocked(UiServiceClient.setModelLabel).mockClear()
	})

	afterEach(() => {
		mocks.showNavbar = true
	})

	it("draws no buttons in the webview and shows the model in the title", () => {
		renderTextArea()

		expect(screen.queryByTestId("files-button")).not.toBeInTheDocument()
		expect(screen.queryByTitle("Open API Settings")).not.toBeInTheDocument()
		expect(screen.getByTestId("mcp-toggle")).toHaveAttribute("data-button", "false")
		expect(screen.getByTestId("rules-toggle")).toHaveAttribute("data-button", "false")
		expect(UiServiceClient.setModelLabel).toHaveBeenCalledWith(expect.objectContaining({ value: "text-only-model" }))
	})

	it("shows the plain title when the model is switched off", () => {
		mocks.buttons = { showModelButton: false }
		renderTextArea()
		mocks.buttons = {}

		expect(UiServiceClient.setModelLabel).toHaveBeenCalledWith(expect.objectContaining({ value: "" }))
	})

	it("opens the model settings", () => {
		mocks.navigateToSettingsModelPicker.mockReset()
		renderTextArea()

		act(() => mocks.clickTitleBarControl("model"))

		expect(mocks.navigateToSettingsModelPicker).toHaveBeenCalledWith({ targetSection: "api-config" })
		expect(mocks.navigateToChat).not.toHaveBeenCalled()
	})

	it("inserts @ and opens the context menu", async () => {
		const { textarea, setInputValue } = renderTextArea()

		act(() => mocks.clickTitleBarControl("context"))

		await waitFor(() => expect(setInputValue).toHaveBeenCalledWith("@"))
		expect(textarea).toHaveFocus()
		expect(screen.getByText("Problems")).toBeInTheDocument()
	})

	it("opens one menu at a time and closes it on a second click", () => {
		renderTextArea()

		act(() => mocks.clickTitleBarControl("servers"))
		expect(mocks.navigateToChat).toHaveBeenCalled()
		expect(screen.getByTestId("mcp-toggle")).toHaveAttribute("data-open", "true")

		act(() => mocks.clickTitleBarControl("rules"))
		expect(screen.getByTestId("mcp-toggle")).toHaveAttribute("data-open", "false")
		expect(screen.getByTestId("rules-toggle")).toHaveAttribute("data-open", "true")

		act(() => mocks.clickTitleBarControl("rules"))
		expect(screen.getByTestId("rules-toggle")).toHaveAttribute("data-open", "false")
	})

	it("opens the file picker unless the attachment limit is reached", () => {
		const { onSelectFilesAndImages } = renderTextArea()
		act(() => mocks.clickTitleBarControl("files"))
		expect(onSelectFilesAndImages).toHaveBeenCalledTimes(1)

		cleanup()
		const full = renderTextArea([], true)
		act(() => mocks.clickTitleBarControl("files"))
		expect(full.onSelectFilesAndImages).not.toHaveBeenCalled()
	})

	it.each([
		["openai-compat:moonshotai/kimi-k3.1-pro", "kimi-k3.1-pro"],
		["ollama:llama3:8b", "llama3:8b"],
		["unknown", "unknown"],
	])("shortens %s to %s", (full, short) => {
		expect(getShortModelName(full)).toBe(short)
	})
})

describe("ChatTextArea image attachments vs. model capability", () => {
	beforeEach(() => {
		mocks.supportsImages = true
		mocks.mode = "act"
		mocks.cloudState = {}
		mocks.navigateToSettingsModelPicker.mockReset()
	})

	it("renders before optional cloud state has hydrated", () => {
		renderTextArea()

		expect(screen.getByPlaceholderText("Type a message")).toBeInTheDocument()
		expect(screen.queryByTestId("mode-switch")).not.toBeInTheDocument()
	})

	it("still takes the image attach path on paste for a text-only model, without a refusal message", () => {
		mocks.supportsImages = false
		const { textarea } = renderTextArea()

		const notCanceled = pasteImage(textarea)

		expect(notCanceled).toBe(false) // preventDefault: the paste was handled as an image, not as text
		expect(screen.queryByText(/ignored/)).not.toBeInTheDocument()
	})

	it("badges attached images and offers a model switch when the model is text-only", () => {
		mocks.supportsImages = false
		renderTextArea([PNG_DATA_URL, PNG_DATA_URL])

		const notice = screen.getByTestId("images-unsupported-notice")
		expect(notice).toHaveTextContent("text-only-model doesn't support images, so the 2 attached images will be ignored.")
		expect(screen.getAllByTestId("image-unsupported-badge")).toHaveLength(2)

		// A native button, so keyboard users get Enter/Space activation without extra handlers.
		const chooseModel = screen.getByRole("button", { name: "Choose an image-capable model" })
		expect(chooseModel.tagName).toBe("BUTTON")
		fireEvent.click(chooseModel)
		expect(mocks.navigateToSettingsModelPicker).toHaveBeenCalledWith({ targetSection: "api-config" })
	})

	it("uses singular wording for one image", () => {
		mocks.supportsImages = false
		renderTextArea([PNG_DATA_URL])

		expect(screen.getByTestId("images-unsupported-notice")).toHaveTextContent("the attached image will be ignored")
		expect(screen.getByTestId("images-unsupported-notice")).toHaveTextContent("or remove it.")
	})

	it("shows nothing extra when the model supports images", () => {
		renderTextArea([PNG_DATA_URL])

		expect(screen.queryByTestId("images-unsupported-notice")).not.toBeInTheDocument()
		expect(screen.queryByTestId("image-unsupported-badge")).not.toBeInTheDocument()
	})

	it("fails open when the model's image support is unknown", () => {
		mocks.supportsImages = undefined
		renderTextArea([PNG_DATA_URL])

		expect(screen.queryByTestId("images-unsupported-notice")).not.toBeInTheDocument()
	})

	it("shows nothing for a text-only model while no images are attached", () => {
		mocks.supportsImages = false
		renderTextArea()

		expect(screen.queryByTestId("images-unsupported-notice")).not.toBeInTheDocument()
	})
})
