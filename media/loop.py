# Folds the frames past the end into the first ones, so that the loop has no seam, and packs them as one animated picture. Its
# first frame is also kept as a still, for people who asked for less motion.
import glob, os, subprocess, sys
from PIL import Image
folder, n, over, out, ms = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
files = sorted(glob.glob(folder + '*.png'))
for i in range(over):
    Image.blend(Image.open(files[n + i]).convert('RGB'), Image.open(files[i]).convert('RGB'), (i + 1) / (over + 1)).save(files[i])
files = files[over:n] + files[:over] # it opens on a clean picture, for whoever sees only the first
subprocess.run(['img2webp', '-loop', '0', '-lossy', '-q', os.environ.get('Q', '78'), '-m', '4', '-d', ms, *files, '-o', out], check=True, stdout=subprocess.DEVNULL)
Image.open(files[0]).convert('RGB').save(out.replace('.webp', '-still.png'), optimize=True)
print(os.path.basename(out), round(os.path.getsize(out) / 1024), 'KB,', n, 'frames')
