import {build} from "vite"
import {writeFileSync} from "node:fs"
if(!process.env.VITE_GAME_ORIGIN || new URL(process.env.VITE_GAME_ORIGIN).origin!==process.env.VITE_GAME_ORIGIN || !process.env.VITE_GAME_ORIGIN.startsWith("https://"))
  throw Error("Set VITE_GAME_ORIGIN to the HTTPS API origin without a trailing slash")
await build({mode:"publicdemo",build:{outDir:"../../../docs",emptyOutDir:true}})
writeFileSync("../../../docs/.nojekyll","")
