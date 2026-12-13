export function createPool(save, threads = Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) {
  const workers = [...Array(threads)].map(() => {
    const w = new Worker(new URL("./runWorker.js", import.meta.url), { type: "module" });
    w.postMessage({ save });
    return w;
  });
  let batch = 0;
  let fail = null;

  function run(tasks, onEach = () => {}) {
    return new Promise((resolve, reject) => {
      const id = ++batch;
      const out = new Array(tasks.length);
      let next = 0, done = 0, busy = 0;
      const size = Math.max(1, Math.min(4, Math.ceil(tasks.length / (threads * 3))));
      fail = reject;
      const feed = (w) => {
        if (next >= tasks.length) {
          if (busy === 0) resolve(out);
          return;
        }
        const chunk = [];
        for (; chunk.length < size && next < tasks.length; next++) chunk.push({ ...tasks[next], key: next });
        busy++;
        w.postMessage({ batch: id, tasks: chunk });
      };
      for (const w of workers) {
        w.onmessage = (e) => {
          if (e.data.batch !== id) return;
          if (e.data.done) {
            busy--;
            feed(w);
            return;
          }
          out[e.data.key] = e.data.run;
          onEach(++done, tasks.length);
        };
        w.onerror = (e) => reject(new Error(e.message || "a run failed"));
        feed(w);
      }
    });
  }

  function terminate() {
    for (const w of workers) w.terminate();
    if (fail) fail(new Error("stopped"));
  }

  return { run, terminate };
}
