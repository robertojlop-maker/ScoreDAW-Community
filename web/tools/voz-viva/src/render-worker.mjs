import { VoiceEngine } from "./engine.mjs?v=20261212-thread1";

const engine = new VoiceEngine();
const running = new Map();
const nativeJobs = new Map(); let nativeSerial = 0, nativeOwner = 0;
const bytes = s => Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function nativeRender(mel,f0,frames) {
  return new Promise((resolve,reject)=>{const token=++nativeSerial;
    nativeJobs.set(token,{resolve,reject});
    self.postMessage({type:'vv-native',id:nativeOwner,token,mel,f0,frames});
  });
}

self.addEventListener("message", async ({ data }) => {
  if(data.type==='vv-native-result') {
    const job=nativeJobs.get(data.token);if(!job)return;nativeJobs.delete(data.token);
    if(data.error)job.reject(new Error(data.error));else {const raw=bytes(data.result.pcm);job.resolve(new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4));}
    return;
  }
  const { id, action, project, dryRoom, noteId } = data;
  nativeOwner=id;globalThis.VozVivaNativeRender=data.nativeSinging?nativeRender:null;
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
