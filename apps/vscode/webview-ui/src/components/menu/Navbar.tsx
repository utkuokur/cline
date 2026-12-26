import { HistoryIcon, PuzzleIcon, SettingsIcon, UserCircleIcon } from "lucide-react"
import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useExtensionState } from "../../context/ExtensionStateContext"

interface NavbarProps {
	startNewTask?: (source: "navbar") => Promise<boolean>
}

export const Navbar = (_: NavbarProps) => {
	const { navigateToHistory, navigateToSettings, navigateToAccount, navigateToMarketplace } = useExtensionState()

	const SETTINGS_TABS = useMemo(
		() => [
			{
				id: "customize",
				name: "Customize",
				tooltip: "Customize",
				icon: PuzzleIcon,
				navigate: navigateToMarketplace,
			},
			{
				id: "history",
				name: "History",
				tooltip: "History",
				icon: HistoryIcon,
				navigate: navigateToHistory,
			},
			{
				id: "account",
				name: "Account",
				tooltip: "Account",
				icon: UserCircleIcon,
				navigate: navigateToAccount,
			},
			{
				id: "settings",
				name: "Settings",
				tooltip: "Settings",
				icon: SettingsIcon,
				navigate: navigateToSettings,
			},
		],
		[navigateToAccount, navigateToHistory, navigateToMarketplace, navigateToSettings],
	)

	return (
		<nav
			className="flex-none flex items-center justify-between bg-transparent gap-2 mb-1 z-10 border-none mr-4!"
			id="cline-navbar-container">
			<div className="flex items-center min-w-0">
				<span className="font-semibold shrink-0">Cline</span>
				<div className="relative flex items-center h-7 min-w-0" id="cline-top-controls" />
			</div>
			<div className="inline-flex items-center gap-2">
				{SETTINGS_TABS.map((tab) => (
					<Tooltip key={`navbar-tooltip-${tab.id}`}>
						<TooltipContent side="bottom">{tab.tooltip}</TooltipContent>
						<TooltipTrigger asChild>
							<Button
								aria-label={tab.tooltip}
								className="p-0 h-7"
								data-testid={`tab-${tab.id}`}
								key={`navbar-button-${tab.id}`}
								onClick={() => tab.navigate()}
								size="icon"
								variant="icon">
								<tab.icon className="stroke-1 [svg]:size-4" size={18} />
							</Button>
						</TooltipTrigger>
					</Tooltip>
				))}
			</div>
		</nav>
	)
}
