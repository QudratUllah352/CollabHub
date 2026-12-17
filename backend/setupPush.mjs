import {generateVAPIDKeys} from "web-push"
import {appendFileSync,readFileSync,existsSync} from "node:fs"
const file=new URL("./.env",import.meta.url)
const old=existsSync(file)?readFileSync(file,"utf8"):""
if(/^VAPID_\w+=.+/m.test(old.replaceAll("\r","")))throw Error("Existing VAPID configuration left unchanged")
const keys=generateVAPIDKeys()
appendFileSync(file,"\nVAPID_PUBLIC_KEY="+keys.publicKey+"\nVAPID_PRIVATE_KEY="+keys.privateKey+"\nVAPID_SUBJECT=mailto:dev@collabhub.local\n",{mode:0o600})
console.log("Development VAPID pair stored in backend/.env. Configure a separate pair and contact address in production.")
