import {build} from 'esbuild'
import {mkdirSync,copyFileSync} from 'node:fs'
await build({entryPoints:['game.js'],bundle:true,minify:true,outfile:'app.js'})
mkdirSync('dist/assets',{recursive:true})

for(const f of ['index.html','app.js','style.css','assets/menu.webp','assets/nunito.ttf','assets/nunito.txt','assets/bahan-kecil.webp','assets/warung.webp','assets/pelanggan.webp','assets/tetangga.webp','assets/logo.webp','assets/mug.webp','assets/warung-senja.webp','assets/warung-malam.webp','assets/kucing.webp','assets/vas.webp','assets/radio.webp','assets/ikon.png','assets/sarung.png','assets/sarung-diam.png','assets/sarung-diam-2x.png','assets/sarung-tekan.png','assets/sarung-tekan-2x.png'])copyFileSync(f,'dist/'+f)
for(const dir of ['.','dist']){
 copyFileSync('node_modules/phaser/dist/phaser.min.js',dir+'/phaser.min.js')
 copyFileSync('node_modules/phaser/LICENSE.md',dir+'/Phaser-LICENSE.md')
}


