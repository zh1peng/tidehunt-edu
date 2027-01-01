// The educational edition exposes the original hunts through 自由狩猎.
// Enter through that visible control on first load and on page reloads.
import {openGame as openEntry} from './browser.mjs'
export function openGame(id,opts={}){
  return openEntry(id,{...opts,classic:true,offline:!process.env.TIDE_URL?.startsWith('http')})
}
