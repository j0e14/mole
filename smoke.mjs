import fs from 'node:fs'
import ts from 'typescript'
import {renderToStaticMarkup} from 'react-dom/server'
import React from 'react'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const file='./.render-test.mjs'
const review='./.review-test.mjs'
try {
fs.writeFileSync(review,ts.transpileModule(fs.readFileSync('Review.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.studio-test.mjs',ts.transpileModule(fs.readFileSync('Studio.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.labs-test.mjs',ts.transpileModule(fs.readFileSync('Labs.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.field-test.mjs',ts.transpileModule(fs.readFileSync('Field.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.ops-test.mjs',ts.transpileModule(fs.readFileSync('Ops.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.execution-test.mjs',ts.transpileModule(fs.readFileSync('Execution.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.builder-test.mjs',ts.transpileModule(fs.readFileSync('Builder.tsx','utf8').replace('./Execution.tsx','./.execution-test.mjs'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
fs.writeFileSync('./.verify-test.mjs',ts.transpileModule(fs.readFileSync('Verify.tsx','utf8').replace('./Builder.tsx','./.builder-test.mjs'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
const src=fs.readFileSync('main.tsx','utf8').replace('./Execution.tsx','./.execution-test.mjs').replace('./Builder.tsx','./.builder-test.mjs').replace('./Verify.tsx','./.verify-test.mjs').replace('./Ops.tsx','./.ops-test.mjs').replace('./Field.tsx','./.field-test.mjs').replace('./Labs.tsx','./.labs-test.mjs').replace('./Studio.tsx','./.studio-test.mjs').replace('./Review.tsx',review).replace("import './style.css'","").replace("import{createRoot}from'react-dom/client'","").split('createRoot(document')[0]+'\nexport default App'
fs.writeFileSync(file,ts.transpileModule(src,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText)
const App=(await import(file)).default
let html=renderToStaticMarkup(React.createElement(App))
for(let k of ['Strata','88.7','54,259','Impact inspector','Process timeline','canvas','Vibration'])assert.ok(html.includes(k),k)
for(const lang of ['ja','en']){
 globalThis.window={localStorage:{getItem:key=>key==='strata.language'?lang:null}}
 const page=renderToStaticMarkup(React.createElement(App))
 for(const word of lang==='ja'?['設計条件','影響分析','木造住宅','杭打ち','一時停止中','工程表','English','88.7']:['Design inputs','Impact inspector','Timber house','Pile driving','Paused','Process timeline','日本語','88.7'])assert.ok(page.includes(word),word)
 assert.ok(page.includes(lang==='ja'?'AI検証デモ':'AI demo'))
 assert.ok(page.includes(lang==='ja'?'埋設管':'Buried pipe'))
 console.log(lang,'rendered')
}
delete globalThis.window
let bundle=fs.readFileSync('outputs/Strata.html','utf8')
assert.ok(!bundle.includes('src="./assets'))
// Keep module scoping when converting the built module to an inline classic script.
assert.ok(bundle.includes('<script defer>"use strict";'), 'No sloppy block-function hoisting')
new vm.Script(bundle.slice(bundle.indexOf('<script defer>')+14,bundle.lastIndexOf('</script>')))
console.log('React static markup and standalone syntax passed')
} finally {fs.rmSync("./.execution-test.mjs",{force:true});fs.rmSync("./.builder-test.mjs",{force:true});fs.rmSync("./.verify-test.mjs",{force:true});fs.rmSync("./.ops-test.mjs",{force:true});fs.rmSync("./.field-test.mjs",{force:true});fs.rmSync("./.labs-test.mjs",{force:true});fs.rmSync('./.studio-test.mjs',{force:true});if(fs.existsSync(review))fs.unlinkSync(review);if(fs.existsSync(file))fs.unlinkSync(file)}
