import { WebviewProvider } from "@core/webview"
import type { StringRequest } from "@shared/proto/cline/common"
import { Empty } from "@shared/proto/cline/common"
import type { Controller } from "../index"

/** Shows the selected model next to the view title. Hosts without a view title ignore it. */
export async function setModelLabel(_controller: Controller, request: StringRequest): Promise<Empty> {
	WebviewProvider.getInstance().setModelLabel(request.value)
	return Empty.create({})
}
