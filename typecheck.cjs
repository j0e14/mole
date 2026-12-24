const ts=require('./node_modules/typescript/lib/typescript.js')
const p=ts.createProgram(['main.tsx','style.d.ts'],{jsx:ts.JsxEmit.ReactJSX,allowImportingTsExtensions:true,noEmit:true,resolveJsonModule:true,allowSyntheticDefaultImports:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true,strict:true})
for (let d of ts.getPreEmitDiagnostics(p))console.log(d.file?.fileName,d.file?.getLineAndCharacterOfPosition(d.start).line+1,ts.flattenDiagnosticMessageText(d.messageText,' '))
if(ts.getPreEmitDiagnostics(p).length)process.exitCode=1
