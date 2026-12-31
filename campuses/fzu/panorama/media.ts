// Published display assets remain on the game host. Never link the private inbox.
export const media = import.meta.env.VITE_GAME_ORIGIN || ""
export const badge = media ? media+"/fzu-seal.png" : ""
