/**
 * Wraps window.fetch once, so every page (most of which swallow errors with catch{})
 * gets: a global progress bar, a "server is waking up" hint, and a visible error toast
 * when a save or load fails — without rewriting every page's fetch calls.
 */
import { emit, toast } from "./ui";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

let inflight = 0;
let slowTimer = null;
let slow = false;

const publish = () => emit("api:activity", { inflight, slow });

function begin() {
  inflight++;
  if (inflight === 1) {
    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => { slow = true; publish(); }, 4000);
  }
  publish();
}
function end() {
  inflight = Math.max(0, inflight - 1);
  if (inflight === 0) { clearTimeout(slowTimer); slow = false; }
  publish();
}

const isApi = (url) => {
  try {
    const u = typeof url === "string" ? url : url?.url;
    return !!u && (u.startsWith(API_URL) || u.includes("/api/"));
  } catch { return false; }
};

const describe = (method, status) => {
  const writing = method && method !== "GET";
  if (status === 0) return writing ? "Couldn't save — check your connection" : "Couldn't load — check your connection";
  if (status >= 500) return writing ? "Server error — that change wasn't saved" : "Server error while loading";
  return writing ? "That change wasn't saved" : "Couldn't load data";
};

export function installApiMonitor() {
  if (window.__vvFetchWrapped) return;
  window.__vvFetchWrapped = true;
  const orig = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    if (!isApi(input) || init.__silent) return orig(input, init);
    const method = (init.method || (typeof input !== "string" && input?.method) || "GET").toUpperCase();
    begin();
    try {
      const res = await orig(input, init);
      // 404 on a GET is often "nothing yet" for settings endpoints — stay quiet.
      if (!res.ok && !(method === "GET" && res.status === 404)) toast.error(describe(method, res.status));
      return res;
    } catch (err) {
      toast.error(describe(method, 0));
      throw err;
    } finally {
      end();
    }
  };
}
