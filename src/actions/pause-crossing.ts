import streamDeck, { action, type KeyDownEvent, SingletonAction, type WillAppearEvent } from "@elgato/streamdeck";

import { BeamerError, send } from "../beamer";
import { type Snapshot, watcher } from "../status";

/** State 0 is crossing on, state 1 is paused; the manifest turns off Stream Deck's own state flip. */
@action({ UUID: "com.incompletebiped.beamer.pause-crossing" })
export class PauseCrossing extends SingletonAction {
	private unsubscribe: (() => void) | undefined;

	override onWillAppear(_ev: WillAppearEvent): void {
		this.unsubscribe ??= watcher.subscribe((snapshot) => void this.show(snapshot));
	}

	override onWillDisappear(): void {
		// Stream Deck removes the disappearing key from this.actions after the event.
		if ([...this.actions].length <= 1) {
			this.unsubscribe?.();
			this.unsubscribe = undefined;
		}
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		try {
			watcher.report({ status: await send("toggle_pause") });
		} catch (error) {
			streamDeck.logger.warn(`toggle_pause: ${error}`);
			watcher.report({ error: error as BeamerError });
			await ev.action.showAlert();
		}
	}

	private async show({ status, error }: Snapshot): Promise<void> {
		const title = error ? (error.reason === "unsupported" ? "Update\nBeamer" : "Beamer\noff") : "";
		for (const key of this.actions) {
			if (!key.isKey()) continue;
			if (status) await key.setState(status.paused ? 1 : 0);
			await key.setTitle(title);
		}
	}
}
