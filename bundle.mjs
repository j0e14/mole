import fs from 'node:fs'
let html=fs.readFileSync('dist/index.html','utf8').replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/,(_,p)=>'<script defer>"use strict";window.addEventListener("DOMContentLoaded",()=>{'+fs.readFileSync('dist/'+p,'utf8').replaceAll('</script','<\\/script')+'\n})</script>').replace(/<link[^>]*href="([^"]+)"[^>]*>/,(_,p)=>'<style>'+fs.readFileSync('dist/'+p,'utf8')+'</style>')
fs.mkdirSync('outputs',{recursive:true});fs.writeFileSync('outputs/Strata.html',html.replace('<meta charset=utf-8>','').replace('<html lang="en">','<html lang="en"><meta charset=utf-8>'))
