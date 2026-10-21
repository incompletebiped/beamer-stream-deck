import { readdirSync } from "node:fs";
import { connect } from "node:net";

/** What Beamer's control line answers to every command (win_app/kvm_bridge_win.py, control_status). */
export type BeamerStatus = {
	ok: true;
	version: string;
	paused: boolean;
	redirecting: boolean;
	on: string | null;
};

export type BeamerCommand = "status" | "pause" | "resume" | "toggle_pause" | "come_home" | "center_home";

/** Why a command did not get a status back. */
export class BeamerError extends Error {
	constructor(
		message: string,
		readonly reason: "not-running" | "unsupported" | "failed",
	) {
		super(message);
	}
}

const PIPE_DIR = "\\\\.\\pipe\\";
const PIPE_NAME = /^Beamer\.Receiver\.\d+$/;
const TIMEOUT_MS = 2000;

/**
 * Beamer listens on `\\.\pipe\Beamer.Receiver.<session>`. The plugin runs in the same session, and
 * the pipe only admits this user, so the first one found is ours.
 */
function findPipe(): string | undefined {
	// For testing against a Beamer on another pipe name.
	if (process.env.BEAMER_PIPE) return PIPE_DIR + process.env.BEAMER_PIPE;
	try {
		const name = readdirSync(PIPE_DIR).find((entry) => PIPE_NAME.test(entry));
		return name ? PIPE_DIR + name : undefined;
	} catch {
		return undefined;
	}
}

export function isBeamerRunning(): boolean {
	return findPipe() !== undefined;
}

/**
 * Sends one command and resolves with Beamer's status. A Beamer without the control line reads the
 * line as a second launch, shows its window and hangs up without answering: that is "unsupported".
 */
export function send(command: BeamerCommand): Promise<BeamerStatus> {
	const pipe = findPipe();
	if (!pipe) {
		return Promise.reject(new BeamerError("Beamer is not running", "not-running"));
	}

	return new Promise((resolve, reject) => {
		let buffer = "";
		let settled = false;
		let connected = false;
		const socket = connect(pipe);
		const finish = (error?: BeamerError, status?: BeamerStatus): void => {
			if (settled) return;
			settled = true;
			socket.destroy();
			if (error) reject(error);
			else resolve(status!);
		};

		socket.setEncoding("utf8");
		socket.setTimeout(TIMEOUT_MS, () => finish(new BeamerError("Beamer did not answer", "failed")));
		socket.on("connect", () => {
			connected = true;
			socket.write(JSON.stringify({ command }) + "\n");
		});
		socket.on("data", (chunk: string) => {
			buffer += chunk;
			const end = buffer.indexOf("\n");
			if (end < 0) return;
			try {
				const reply = JSON.parse(buffer.slice(0, end));
				if (reply.ok) finish(undefined, reply as BeamerStatus);
				else finish(new BeamerError(reply.error ?? "Beamer refused the command", "failed"));
			} catch {
				finish(new BeamerError("Beamer sent an unreadable answer", "failed"));
			}
		});
		socket.on("end", () => finish(new BeamerError("This Beamer has no control commands", "unsupported")));
		socket.on("close", () => finish(new BeamerError("This Beamer has no control commands", "unsupported")));
		// Once connected, a broken pipe (EPIPE) is the stock Beamer hanging up, not Beamer being gone.
		socket.on("error", (err) =>
			finish(connected ? new BeamerError("This Beamer has no control commands", "unsupported") : new BeamerError(err.message, "not-running")),
		);
	});
}
