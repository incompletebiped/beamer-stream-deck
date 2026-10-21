import streamDeck from "@elgato/streamdeck";

import { BeamerError, type BeamerStatus, isBeamerRunning, send } from "./beamer";

export type Snapshot = { status?: BeamerStatus; error?: BeamerError };
type Listener = (snapshot: Snapshot) => void;

const POLL_MS = 1500;

/**
 * Polls Beamer's status while any key is showing, so a pause from the tray or another machine
 * shows on the key too. A Beamer without the control line shows its window on every command, so
 * after one "unsupported" the poll only watches for Beamer to restart (a new build) before asking again.
 */
class StatusWatcher {
	private readonly listeners = new Set<Listener>();
	private timer: NodeJS.Timeout | undefined;
	private unsupported = false;
	private wasRunning = false;
	last: Snapshot = {};

	subscribe(listener: Listener): () => void {
		this.listeners.add(listener);
		listener(this.last);
		if (!this.timer) {
			this.timer = setInterval(() => void this.poll(), POLL_MS);
			void this.poll();
		}
		return () => {
			this.listeners.delete(listener);
			if (this.listeners.size === 0 && this.timer) {
				clearInterval(this.timer);
				this.timer = undefined;
			}
		};
	}

	/** Called with what a key press got back, so every key updates at once. */
	report(snapshot: Snapshot): void {
		this.unsupported = snapshot.error?.reason === "unsupported";
		this.publish(snapshot);
	}

	private async poll(): Promise<void> {
		const running = isBeamerRunning();
		if (!running || (this.unsupported && this.wasRunning)) {
			if (!running) this.unsupported = false;
			this.wasRunning = running;
			if (!running) this.publish({ error: new BeamerError("Beamer is not running", "not-running") });
			return;
		}
		this.wasRunning = true;
		try {
			this.report({ status: await send("status") });
		} catch (error) {
			streamDeck.logger.debug(`status poll: ${error}`);
			this.report({ error: error as BeamerError });
		}
	}

	private publish(snapshot: Snapshot): void {
		this.last = snapshot;
		for (const listener of this.listeners) listener(snapshot);
	}
}

export const watcher = new StatusWatcher();
