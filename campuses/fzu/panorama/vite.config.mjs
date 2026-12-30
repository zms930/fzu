import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'
export default defineConfig({base:'./',define:{__SCHOOL__:readFileSync('../campus.json','utf8')},build:{target:'esnext'}})
