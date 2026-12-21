const fs=require('fs')
fs.cpSync('public','dist',{recursive:true})
if(fs.existsSync('firebase-applet-config.json'))fs.copyFileSync('firebase-applet-config.json','dist/firebase-applet-config.json')
fs.writeFileSync('dist/index.html',fs.readFileSync('public/index.html','utf8').replace('<!--BANK-->',()=>'<script>window.BANK='+JSON.stringify(require('./bank.json')).replaceAll('<','\\u003c')+'</script>'))
