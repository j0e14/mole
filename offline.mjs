// Offline test resolution only. Source builds use the normal package manager.
import {registerHooks} from 'node:module'
const files = new Map([['three','three.module.min.js'],['fflate','browser.js'],['@dimforge/rapier3d-compat','rapier.mjs']])
registerHooks({
 resolve(specifier,context,next){
  if(!files.has(specifier))return next(specifier,context)
  return {shortCircuit:true,url:new URL('./offline/'+files.get(specifier),import.meta.url).href}
 }
})
