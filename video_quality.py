import re,json,subprocess
from pathlib import Path
import numpy as np
def stamp(t):
 h,m,s=t.split(':')
 return 3600*int(h)+60*int(m)+float(s.replace(',','.'))
out={}
for path in (Path('videos'),Path('pilot/videos')):
 for name,width,height in [('landscape.mp4',192,108),('portrait.mp4',108,192),('square.webm',108,108)]:
  video=path/name
  text=video.with_suffix('.srt').read_text()
  cues=[]
  for a,b,line in re.findall(r'([0-9:,]+) --> ([0-9:,]+)\n([^\n]+)',text):
   cues.append([stamp(a),stamp(b),round(len(line)/(stamp(b)-stamp(a)),2)])
  raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(video),'-vf',f'scale={width}:{height}','-f','rawvideo','-pix_fmt','gray','pipe:1'])
  frames=np.frombuffer(raw,np.uint8).reshape((-1,height,width))
  delta=np.abs(np.diff(frames.astype(np.int16),axis=0)).mean(axis=(1,2))
  jumps=[(round((k+1)/30,3),round(float(delta[k]),2)) for k in np.argsort(-delta)[:len(cues)+1]]
  interior=[float(n) for k,n in enumerate(delta) if min(abs((k+1)/30-t) for pair in cues for t in pair[:2])>.1]
  out[str(video)]=dict(frames=len(frames),cues=cues,peakCharactersPerSecond=max(x[2] for x in cues),largestLumaChanges=jumps,peakAwayFromCuts=round(max(interior),3))
  print(video,len(frames),max(x[2] for x in cues),jumps[:3],max(interior))
Path('evaluation/v31/video-analysis.json').write_text(json.dumps(out,indent=2))
