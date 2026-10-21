import streamDeck, { action, type KeyDownEvent, SingletonAction } from "@elgato/streamdeck";

import { BeamerError, send } from "../beamer";
import { watcher } from "../status";

type Settings = { center?: boolean };

/**
 * The escape hatch: this machine takes its keyboard and mouse back from whichever machine they are
 * on, even one with crossing paused, and by default puts the pointer in the middle of its main display.
 */
@action({ UUID: "com.incompletebiped.beamer.come-home" })
export class ComeHome extends SingletonAction<Settings> {
	override async onKeyDown(ev: KeyDownEvent<Settings>): Promise<void> {
		try {
			const status = await send(ev.payload.settings.center === false ? "come_home" : "center_home");
			watcher.report({ status });
			await ev.action.showOk();
		} catch (error) {
			streamDeck.logger.warn(`come home: ${error}`);
			watcher.report({ error: error as BeamerError });
			await ev.action.showAlert();
		}
	}
}
