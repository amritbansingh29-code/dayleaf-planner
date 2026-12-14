import fs from 'node:fs'
const assets={}
for(const [file,type] of Object.entries({'index.html':'text/html','app.js':'text/javascript','hills.svg':'image/svg+xml'}))assets['/'+file]=[type,fs.readFileSync('client/'+file,'utf8')]
assets['/']=assets['/index.html']
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.mkdirSync('dist/public',{recursive:true})
fs.cpSync('client','dist/public',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker.mjs'))
