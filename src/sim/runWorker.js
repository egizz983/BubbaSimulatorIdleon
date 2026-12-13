import { runOnce } from "./runner.js";

let save = null;

self.onmessage = (e) => {
  if (e.data.save) {
    save = e.data.save;
    return;
  }
  const { batch, tasks } = e.data;
  for (const task of tasks) {
    const run = runOnce(save, task.strategy, task.seed);
    self.postMessage({ batch, key: task.key, run: task.full ? run : { t: run.t, done: run.done } });
  }
  self.postMessage({ batch, done: true });
};
