const fs=require('fs')
fs.cpSync('public','dist',{recursive:true})
fs.writeFileSync('dist/index.html',fs.readFileSync('public/index.html','utf8').replace('<!--BANK-->',()=>'<script>window.BANK='+JSON.stringify(require('./bank.json')).replaceAll('<','\\u003c')+'</script>'))
