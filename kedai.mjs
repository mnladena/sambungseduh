// What coins buy: [id, name, price, levels to finish first, stars to collect first]. The first item of each slot is free.
// Pictures come from tools/kedai.py and tools/hiasan.py.
export const shop=[
 {slot:'meja',name:'Meja bar',items:[['','Kosong',0],['vas','Vas bunga',15],['radio','Radio',30],['kaktus','Si Kaktus',40],['kucing','Si Oyen',60],['kue','Kue stroberi',80],['seduh','Seduh manual',45,30],['gramofon','Gramofon',50,50],['salju','Bola salju',60,80],['koki','Si Koki',60,110]]},
 {slot:'dinding',name:'Dinding',items:[['','Polos',0],['bendera','Bendera',20],['lampu','Lampu hias',25],['bintang','Bintang',30,20],['daun','Daun rambat',50,60],['hati','Hati',50,100]]},
 {slot:'suasana',name:'Suasana',items:[['pagi','Pagi',0],['senja','Senja',40],['hujan','Hujan',60],['malam','Malam',80],['sakura','Sakura',0,0,50],['laut','Tepi laut',0,0,150],['bersalju','Salju',0,0,250]]},
 {slot:'nampan',name:'Nampan',items:[['','Kayu',0]]},
 {slot:'tatakan',name:'Tatakan gelas',items:[['','Permen',0]]}
]
// Every tenth level opens one thing. Where no handmade item is due, the cafe paints a new tray, without end.
const paints=[['Pandan',128],['Stroberi',348],['Laut',205],['Kunyit',40],['Lavender',265],['Toska',172],['Jeruk',22],['Teratai',318],['Zaitun',75],['Langit',222],['Anggur',290],['Bata',8]]
const patterns=['','garis','bintik','kotak'],crafted=shop.flatMap(s=>s.items.map(i=>i[3]).filter(Boolean)),rooms=shop.flatMap(s=>s.items.map(i=>i[4]).filter(Boolean))
// The n-th colour and pattern.
function paint(n){
 const [name,hue]=paints[n%12],lap=Math.floor(n/48),pattern=Math.floor(n/12)%4
 return {name:[name,patterns[pattern],lap?lap+1:''].filter(Boolean).join(' '),hue:(hue+lap*15)%360,pattern}
}
// Painted tray of a level: its number tells colour and pattern.
export function tray(level){
 const n=level/10-1-crafted.filter(l=>l<level).length,{name,hue,pattern}=paint(n)
 return {item:['n'+level,name,Math.min(50,25+n*5),level],hue,pattern}
}
// Every fifty stars give one thing for free: a room, or else a painted coaster.
export function coaster(stars){
 const {name,hue,pattern}=paint(stars/50-1-rooms.filter(s=>s<stars).length)
 return {item:['t'+stars,name,0,0,stars],hue,pattern}
}
export function gift(stars){
 if(!stars||stars%50)return null
 return shop.flatMap(s=>s.items).find(i=>i[4]===stars)||coaster(stars).item
}
// The thing that opens once this many levels are done.
export function opening(level){
 if(!level)return null
 for(const s of shop)for(const i of s.items)if(i[3]===level)return i
 return level%10===0?tray(level).item:null
}
// Everything a slot sells so far, the newest painted tray first.
export function stock(slot,top,stars=0){
 const items=shop.find(s=>s.slot===slot).items.filter(i=>(i[3]||0)<=top&&(i[4]||0)<=stars)
 if(slot==='nampan')for(let l=10;l<=top;l+=10)if(!crafted.includes(l))items.splice(1,0,tray(l).item)
 if(slot==='tatakan')for(let n=50;n<=stars;n+=50)if(!rooms.includes(n))items.splice(1,0,coaster(n).item)
 return items
}
export const guests=['Laras','Dimas','Nisa','Pak Joko','Bu Sari','Tara','Mbah Karto','Kirana']
// In the two chapters with fixed customer traits keep the original pairings.
export function customerAt(level){
 const theme=Math.floor(level/10)%8
 return level<80||theme===4||theme===7?level%5:(level+5)%guests.length
}
// What each customer says when the cup is right.
export const thanks=[
 ['Makasih!','Pas di lidah!','Wah, aku jadi dapat ide!'],
 ['Makasih, Kak!','Gas lagi, nih!','Segar! Siap antar lagi.'],
 ['Makasih!','Rapi sekali.','Nah, ini baru pas.'],
 ['Makasih, Mas!','Seperti biasa, enak.','Hangat sampai hati.'],
 ['Makasih, Nak!','Wah, juara!','Besok saya ke sini lagi.'],
 ['Pas buat siaran!','Makasih, ya!','Boleh kurekam bunyinya?'],
 ['Maturnuwun, Nak.','Wangi sekali.','Ah, rasa kebun sendiri.'],
 ['Mekar deh, senyumku!','Terima kasih!','Harum kayak melati!']
]
// Each customer tells the next part after this many orders.
export const milestones=[2,5,9,12,15]
export const stories=[
 ['Aku penulis, tapi sering lupa menaruh catatan sendiri. Makanya aku menulis di sini.',
  'Tokoh di novelku seorang barista. Mirip kamu, tapi jangan bilang siapa-siapa.',
  'Novelku selesai! Halaman pertamanya: untuk kedai yang selalu ingat pesananku.',
  'Pembaca pertamaku mengirim surat. Katanya, novelku bikin ingin minum kopi.',
  'Buku keduaku mulai hari ini, di meja yang sama. Temani aku, ya.'],
 ['Aku kurir sepeda. Kedai ini satu-satunya perhentian yang tidak ada di jadwal.',
  'Kemarin aku antar surat cinta. Penerimanya menangis, aku ikut terharu.',
  'Hari ini aku libur. Ternyata kopimu lebih enak kalau diminum pelan.',
  'Tiap Minggu aku bersepeda dengan adikku. Garis akhirnya selalu di sini.',
  'Jadwal baruku: antar paket, antar surat, minum kopi. Yang terakhir wajib.'],
 ['Aku perajin keramik. Miring satu milimeter saja, cangkirnya kubuat ulang.',
  'Cangkir retak kemarin tidak kubuang. Kutambal, malah jadi cantik.',
  'Ini cangkir buatanku untuk kedaimu. Agak miring, sengaja kubiarkan.',
  'Ada yang mau membeli cangkir miringku! Kubuat lagi, miringnya beda-beda.',
  'Bulan depan aku buka kelas keramik. Cangkir jelek boleh ikut.'],
 ['Dulu istri saya yang memesan. Saya cuma ikut bilang: seperti biasa.',
  'Dia sedang di rumah anak kami, jauh. Kopi ini bikin terasa dekat.',
  'Besok dia pulang! Siapkan dua gelas, ya. Seperti biasa.',
  'Kemarin dia kemari. Sekarang kamu tahu kenapa saya sering tersenyum.',
  'Kami sepakat, tiap Jumat ke sini. Dua gelas, satu meja.'],
 ['Gelas kedua itu buat satpam di depan. Dia tidak pernah minta, jadi saya yang ingat.',
  'Dulu saya jualan kopi keliling. Saya tahu rasanya menunggu pembeli pertama.',
  'Kedai ini mirip gerobak lama saya. Hangat. Jaga baik-baik, ya.',
  'Satpam depan mentraktir saya tadi. Kopi paling enak seumur hidup.',
  'Resep gerobak saya untuk kamu saja: sabar, hangat, dan ingat nama orang.'],
 ['Aku Tara, penyiar radio malam. Boleh kurekam bunyi sendokmu mengaduk kopi?',
  'Kemarin rekamannya kuputar di radio. Ada yang menelepon, katanya sendokmu fals.',
  'Ternyata penelepon itu Nisa! Dia tahu cangkir buatannya cuma dari bunyinya.',
  'Nisa datang ke studio bawa enam cangkir. Kami main lagu pakai sendok sampai pagi.',
  'Dengar pembuka acaraku yang baru? Denting pertama itu dari mejamu.'],
 ['Dulu Mbah menanam dua pohon kopi. Satu buat Mbah, satu lagi buat burung.',
  'Burungnya tak paham pembagian, Nak. Buah di dua pohon itu habis semua.',
  'Tadi Mbah nemu bibit kopi di balik pagar. Rupanya si burung ikut menanam.',
  'Bibitnya sudah setinggi lutut. Mbah bawakan satu buat halaman kedai, ya.',
  'Nah, kopimu hari ini dari panen pertama pohon kita. Separuh buahnya Mbah sisakan di dahan.'],
 ['Aku jual bunga di stasiun. Setiap Jumat ada yang pesan satu tangkai tanpa nama.',
  'Pesannya cuma begini, “Tolong taruh di bangku paling ujung.” Aku jadi penasaran.',
  'Tadi aku lihat seorang ibu mengambil bunganya. Dia meninggalkan secarik kertas.',
  'Di kertas itu ada gambar bunga yang sama. Di bawahnya tertulis, “Giliranmu, ya.”',
  'Jumat ini kutinggal dua tangkai. Satu buat ibu itu, satu lagi buat siapa pun yang mau menggambar.']
]
