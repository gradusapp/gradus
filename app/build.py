# Builds the site into ../site: index.html with the logo, fb.js bundle, xlsx.js, service worker, manifest.
import re,os,shutil,subprocess,time,json
here=os.path.dirname(os.path.abspath(__file__));out=os.path.join(here,'..','docs');os.makedirs(out,exist_ok=True)
t=open(os.path.join(here,'src','app.html')).read()
svg=open(os.path.join(here,'..','enso_final.svg')).read()
inner=re.sub(r'(\d+\.\d)\d',r'\1',re.search(r'<svg[^>]*>(.*)</svg>',svg,re.S).group(1))
ver=time.strftime('%Y%m%d%H%M%S')
open(os.path.join(out,'index.html'),'w').write(t.replace('<!--ENSO-->',inner).replace('__VER__',ver))
subprocess.run([os.path.join(here,'node_modules','.bin','esbuild'),os.path.join(here,'src','fb.js'),'--bundle','--minify','--format=iife','--target=es2019','--outfile='+os.path.join(out,'fb.js')],check=True)
shutil.copy(os.path.join(here,'node_modules','xlsx','dist','xlsx.full.min.js'),os.path.join(out,'xlsx.js'))
open(os.path.join(out,'sw.js'),'w').write(open(os.path.join(here,'src','sw.js')).read().replace('__VER__',ver))
json.dump({"name":"Kaizen","short_name":"Kaizen","description":"Un poco mejor cada semana","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#0F0E0D","theme_color":"#0F0E0D","lang":"es",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(os.path.join(out,'manifest.webmanifest'),'w'),ensure_ascii=False)
for f in os.listdir(os.path.join(here,'icons')):shutil.copy(os.path.join(here,'icons',f),os.path.join(out,f))
print('built',ver)
