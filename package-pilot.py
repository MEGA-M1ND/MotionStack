"""Build the offline ZIP from an explicit allowlist after npm run build."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re
with ZipFile('MotionStack-Pilot.zip','w',compression=ZIP_DEFLATED) as bundle:
 bundle.write('CUSTOMER_PILOT_GUIDE.md','START-HERE.md')
 bundle.write('pilot/server.mjs','server.mjs')
 for name in ['react','react-dom','scheduler','lucide-react','zod','@fontsource-variable/inter']:
  bundle.write('node_modules/'+name+'/LICENSE','licenses/'+name.replace('/','-')+'.txt')
 for f in [Path('dist/index.html'),Path('dist/logo.svg'),*Path('dist/assets').iterdir()]:
  assert f.suffix in {'.js','.css','.html','.woff2','.svg'}
  if f.suffix=='.js':assert not re.search(rb'sk-[A-Za-z0-9_-]{24,}|OPENAI_API_KEY|Bearer sk-',f.read_bytes())
  bundle.write(f,'app/'+str(f.relative_to('dist')).replace('\\','/'))
 for video in ('landscape.mp4','portrait.mp4','square.webm'):
  for f in [Path(video),Path(video).with_suffix('.srt')]:
   bundle.write(Path('pilot/videos')/f,'videos/'+f.name)
