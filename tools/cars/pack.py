# joins the Teslas' out/*.bin into js/tesla-shape.js, copies the other cars' .bin files as they are, and copies the pictures
import base64,shutil,os
R=os.path.abspath(__file__).rsplit('/',3)[0]+'/'; os.makedirs(R+'cars',exist_ok=True)
open(R+'js/tesla-shape.js','w').write("// The shape of the two Teslas, made by tools/cars/make.py. Each: counts, points, directions, picture spots, triangles (one half of the car).\n'use strict';\nwindow.TESLA_SHAPE = {\n"+''.join(f"  {k}: '{base64.b64encode(open(f'out/{k}.bin','rb').read()).decode()}',\n" for k in('model3','modely'))+'};\n')
for k in('model3','modely'): shutil.copy(f'out/{k}.webp',R+f'cars/{k}.webp')
for k in('camry','prius','soul','chal','rio'):
    for e in('bin','webp'): shutil.copy(f'out/{k}.{e}',R+f'cars/{k}.{e}')
