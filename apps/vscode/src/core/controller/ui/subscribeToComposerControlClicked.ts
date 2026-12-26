import type { EmptyRequest } from "@shared/proto/cline/common"
import { String as ProtoString } from "@shared/proto/cline/common"
import type { ComposerControl } from "@/shared/composer-controls"
import { Logger } from "@/shared/services/Logger"
import { getRequestRegistry, type StreamingResponseHandler } from "../grpc-handler"
import type { Controller } from "../index"

const activeComposerControlSubscriptions = new Set<StreamingResponseHandler<ProtoString>>()

export async function subscribeToComposerControlClicked(
	_controller: Controller,
	_request: EmptyRequest,
	responseStream: StreamingResponseHandler<ProtoString>,
	requestId?: string,
): Promise<void> {
	activeComposerControlSubscriptions.add(responseStream)

	const cleanup = () => {
		activeComposerControlSubscriptions.delete(responseStream)
	}

	if (requestId) {
		getRequestRegistry().registerRequest(requestId, cleanup, { type: "composerControlClicked_subscription" }, responseStream)
	}
}

export async function sendComposerControlClickedEvent(control: ComposerControl): Promise<void> {
	const promises = Array.from(activeComposerControlSubscriptions).map(async (responseStream) => {
		try {
			await responseStream(ProtoString.create({ value: control }), false)
		} catch (error) {
			Logger.error("Error sending composerControlClicked event:", error)
			activeComposerControlSubscriptions.delete(responseStream)
		}
	})

	await Promise.all(promises)
}
