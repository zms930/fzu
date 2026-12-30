/** Local builds never talk to production. Set the API origin at build time. */
const base = import.meta.env.VITE_GAME_ORIGIN || ""
export function api(path:string, init:RequestInit={}) {
  if (!path.startsWith("/api/")) throw Error("Unexpected API path")
  return fetch(base + path, {...init, credentials:"include", redirect:"error"})
}
