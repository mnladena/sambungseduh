import {build} from 'esbuild'
import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
await build({entryPoints:['game.js'],bundle:true,minify:true,outfile:'app.js'})
mkdirSync('dist/assets',{recursive:true})

const files=['index.html','manifest.webmanifest','assets/ikon-192.png','assets/ikon-512.png','assets/ikon-penuh.png','app.js','style.css','assets/menu.webp','assets/nunito.ttf','assets/nunito.txt','assets/bahan-kecil.webp','assets/warung.webp','assets/pelanggan.webp','assets/tetangga.webp','assets/tamu.webp','assets/logo.webp','assets/mug.webp','assets/warung-senja.webp','assets/warung-hujan.webp','assets/kaktus.webp','assets/kue.webp','assets/seduh.webp','assets/gramofon.webp','assets/salju.webp','assets/koki.webp','assets/warung-malam.webp','assets/warung-sakura.webp','assets/warung-laut.webp','assets/warung-salju.webp','assets/minuman.webp','assets/kucing.webp','assets/vas.webp','assets/radio.webp','assets/ikon.png','assets/sarung.png','assets/sarung-diam.png','assets/sarung-diam-2x.png','assets/sarung-tekan.png','assets/sarung-tekan-2x.png']
for(const f of files)copyFileSync(f,'dist/'+f)
for(const dir of ['.','dist']){
 copyFileSync('node_modules/phaser/dist/phaser.min.js',dir+'/phaser.min.js')
 copyFileSync('node_modules/phaser/LICENSE.md',dir+'/Phaser-LICENSE.md')
}
// The service worker keeps every file for offline play. Its name changes whenever a file does.
files.push('phaser.min.js')
const hash=createHash('sha256');for(const f of files)hash.update(readFileSync('dist/'+f))
writeFileSync('dist/sw.js',readFileSync('sw.js','utf8').replace('VERSION',hash.digest('hex').slice(0,12)).replace('FILES',JSON.stringify(['./',...files])))
