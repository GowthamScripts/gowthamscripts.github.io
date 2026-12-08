/**
 * The Ably connection for the temporary exam feature. Loaded only with a dynamic import,
 * so ordinary visitors never download Ably or connect to it.
 *
 * Ably setup (dashboard):
 * - One API key with publish + subscribe on the channel "exam", set as NEXT_PUBLIC_ABLY_KEY.
 *   It is built into the page, so anyone reading the page source can use it: delete the key
 *   once the exam is over.
 * - A channel rule for "exam" with "Persist last message" on, so /exam/live can load the
 *   latest state even when it is opened long after the student's last answer.
 */
import { type PubSubClient, type RealtimeChannel, createClient } from "@ably/pubsub-device";
import { type ExamState, parseState } from "@/lib/exam/core";

export const channelName = "exam";
const messageName = "state";

export type Status = "off" | "connecting" | "connected" | "offline";

let client: PubSubClient | null = null;
let channel: RealtimeChannel | null = null;
let latest: ExamState | null = null;
let status: Status = process.env.NEXT_PUBLIC_ABLY_KEY ? "connecting" : "off";

const stateListeners = new Set<(state: ExamState) => void>();
const statusListeners = new Set<(status: Status) => void>();

function connect(): RealtimeChannel | null {
  if (channel) return channel;
  const key = process.env.NEXT_PUBLIC_ABLY_KEY;
  if (!key) return null;

  // The device client (MAU-priced accounts refuse the older `ably` package). One shared clientId.
  client = createClient({ key, clientId: "exam" });
  client.connection.on((change) => {
    const next: Status =
      change.current === "connected"
        ? "connected"
        : change.current === "connecting" || change.current === "initialized"
          ? "connecting"
          : "offline";
    if (next === status) return;
    status = next;
    statusListeners.forEach((listener) => listener(status));
  });

  // rewind=1: on attach, replay the most recent message, which holds the whole state.
  channel = client.channels.get(channelName, { params: { rewind: "1" } });
  void channel.subscribe(messageName, (message) => {
    const state = parseState(message.data);
    if (!state) return;
    latest = state;
    stateListeners.forEach((listener) => listener(state));
  });
  return channel;
}

/** Listens for exam state. Calls back at once with the latest state, if one has arrived. */
export function subscribeState(listener: (state: ExamState) => void): () => void {
  connect();
  stateListeners.add(listener);
  if (latest) listener(latest);
  return () => stateListeners.delete(listener);
}

/** Listens for the connection status. Calls back at once with the current one. */
export function subscribeStatus(listener: (status: Status) => void): () => void {
  connect();
  statusListeners.add(listener);
  listener(status);
  return () => statusListeners.delete(listener);
}

/** Sends the whole state. Messages sent while connecting are queued by Ably. */
export async function publishState(state: ExamState): Promise<void> {
  const ch = connect();
  if (!ch) return;
  await ch.publish(messageName, state);
}
