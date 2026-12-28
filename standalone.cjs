// Offline build for workstations without the npm registry. Standard Vite build remains available.
const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8')
const {babelTransform}=require(process.env.BABEL_BUNDLE||require.resolve('playwright').split('index.js')[0]+'lib/transform/babelBundle.js')
const bridge=read('offline/react-runtime.js')
let js='(()=>{const libs=(()=>{'+bridge+';return {"react":_e(),"react/jsx-runtime":I,"react-dom/client":we,"./style.css":{}}})();const factories={};function require(id){if(id in libs)return libs[id];if(!factories[id])throw Error(id);const out=libs[id]={};factories[id](out,require);return out}\n'
const files=Object.fromEntries(fs.readdirSync('.').filter(f=>/\.tsx?$/.test(f)&&!f.endsWith('.d.ts')).map(k=>['./'+k,k]))
Object.assign(files,{'three':'offline/three.module.min.js','./three.core.min.js':'offline/three.core.min.js','@dimforge/rapier3d-compat':'offline/rapier.mjs','fflate':'offline/browser.js','three/examples/jsm/renderers/SVGRenderer.js':'offline/svg.js'})
for(const [k,f] of Object.entries(files)){
 const body=babelTransform(read(f).replace(/ with {type:'json'}/g,''),f.replace('.mjs','.js'),false,[],[]).code.split('//# sourceMappingURL=')[0]
 js+='factories['+JSON.stringify(k)+']=function(exports,require){\n'+body+'\n};\n'
}
for (const id of ["catalog","methods"])js+="libs['./"+id+".json']="+read(id+".json")+";\n"
js+='require("./main.tsx")})();'
new Function(js)
let html=read('index.html').replace('<script type="module" src="./main.tsx"></script>',()=>'<style>'+read('style.css')+'</style><script defer>'+js.replaceAll('</script','<\\/script')+'</script>')
fs.mkdirSync('dist',{recursive:true})
for(const f of ['Strata.html','dist/index.html','dist/Strata.html'])fs.writeFileSync(f,html)
fs.copyFileSync('Project.html','dist/Project.html')
