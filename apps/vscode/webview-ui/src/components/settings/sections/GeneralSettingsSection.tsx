import type { TopBarButtonSetting } from "@shared/composer-controls"
import { VSCodeCheckbox, VSCodeLink } from "@vscode/webview-ui-toolkit/react"
import { UserCircleIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useExtensionState } from "@/context/ExtensionStateContext"
import PreferredLanguageSetting from "../PreferredLanguageSetting"
import Section from "../Section"
import { updateSetting } from "../utils/settingsHandlers"

interface GeneralSettingsSectionProps {
	renderSectionHeader: (tabId: string) => JSX.Element | null
}

const BUTTON_OPTIONS: { setting: TopBarButtonSetting | "showModelButton"; label: string; description: string }[] = [
	{
		setting: "showModelButton",
		label: "Show model button",
		description: "Show the current model in the message box. Click it to choose another one.",
	},
	{
		setting: "showAddContextButton",
		label: "Show Add Context button",
		description: "Insert @ from the top bar to add files, folders, problems or Git commits. Typing @ always works.",
	},
	{
		setting: "showMcpServersButton",
		label: "Show MCP servers button",
		description: "Turn MCP servers on and off from the top bar.",
	},
	{
		setting: "showRulesButton",
		label: "Show rules and skills button",
		description: "Manage rules, workflows, hooks and skills from the top bar.",
	},
	{
		setting: "showCustomizeButton",
		label: "Show Customize button",
		description: "Find and install skills, MCP servers and plugins from the top bar.",
	},
]

const GeneralSettingsSection = ({ renderSectionHeader }: GeneralSettingsSectionProps) => {
	const extensionState = useExtensionState()
	const { telemetrySetting, remoteConfigSettings, showCost, navigateToAccount } = extensionState

	const handleShowCostChange = (event: Event) => {
		const target = event.target as HTMLInputElement
		updateSetting("showCost", target.checked)
	}

	return (
		<div>
			{renderSectionHeader("general")}
			<Section>
				<PreferredLanguageSetting />

				<div className="mb-[5px]">
					<div className="flex items-center gap-2 mb-[5px]">
						<VSCodeCheckbox checked={showCost !== false} onChange={(event) => handleShowCostChange(event as Event)}>
							Show API cost
						</VSCodeCheckbox>
					</div>
					<p className="text-sm mt-[5px] text-description">
						Display estimated API usage costs in the active task header and task history.
					</p>
				</div>

				{BUTTON_OPTIONS.map(({ setting, label, description }) => (
					<div className="mb-[5px]" key={setting}>
						<div className="flex items-center gap-2 mb-[5px]">
							<VSCodeCheckbox
								checked={!!extensionState[setting]}
								onChange={(event) => updateSetting(setting, (event.target as HTMLInputElement).checked)}>
								{label}
							</VSCodeCheckbox>
						</div>
						<p className="text-sm mt-[5px] text-description">{description}</p>
					</div>
				))}

				<div className="mb-[5px]">
					<Tooltip>
						<TooltipContent hidden={remoteConfigSettings?.telemetrySetting === undefined}>
							This setting is managed by your organization's remote configuration
						</TooltipContent>
						<TooltipTrigger asChild>
							<div className="flex items-center gap-2 mb-[5px]">
								<VSCodeCheckbox
									checked={telemetrySetting !== "disabled"}
									disabled={remoteConfigSettings?.telemetrySetting === "disabled"}
									onChange={(e: any) => {
										const checked = e.target.checked === true
										updateSetting("telemetrySetting", checked ? "enabled" : "disabled")
									}}>
									Allow error and usage reporting
								</VSCodeCheckbox>
								{!!remoteConfigSettings?.telemetrySetting && (
									<i className="codicon codicon-lock text-description text-sm" />
								)}
							</div>
						</TooltipTrigger>
					</Tooltip>

					<p className="text-sm mt-[5px] text-description">
						Help improve Cline by sending usage data and error reports. Reports don't include your code or prompts,
						except for requests to the Cline and ClinePass providers. See our{" "}
						<VSCodeLink
							className="text-inherit"
							href="https://docs.cline.bot/more-info/telemetry"
							style={{ fontSize: "inherit", textDecoration: "underline" }}>
							telemetry overview
						</VSCodeLink>{" "}
						and{" "}
						<VSCodeLink
							className="text-inherit"
							href="https://cline.bot/privacy"
							style={{ fontSize: "inherit", textDecoration: "underline" }}>
							privacy policy
						</VSCodeLink>{" "}
						for more details.
					</p>
				</div>

				<div className="mb-[5px]">
					<Button onClick={navigateToAccount} size="sm" variant="secondary">
						<UserCircleIcon />
						Account
					</Button>
					<p className="text-sm mt-[5px] text-description">
						Sign in to Cline, or see the credits and usage of your account.
					</p>
				</div>
			</Section>
		</div>
	)
}

export default GeneralSettingsSection
