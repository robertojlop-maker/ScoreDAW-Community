import { VoiceEngine } from "./engine.mjs";

const engine = new VoiceEngine();
const running = new Map();

self.addEventListener("message", async ({ data }) => {
  const { id, action, project, dryRoom, noteId } = data;
  if (action === "cancel") {
    running.get(id)?.abort();
    return;
  }
  const controller = new AbortController();
  running.set(id, controller);
  try {
    const result = action === "reference" ? await engine.reference(project, noteId) : await engine.render(project, {
      dryRoom, signal: controller.signal,
      onProgress(progress) { self.postMessage({ id, progress }); },
    });
    controller.signal.throwIfAborted();
    self.postMessage({ id, result }, result.channels.map(channel => channel.buffer));
  } catch (error) {
    self.postMessage({ id, error: error.message });
  } finally {
    running.delete(id);
  }
});
