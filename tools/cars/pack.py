# joins out/*.bin into js/tesla-shape.js and copies the pictures
import base64,shutil,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../'); os.makedirs(R+'cars',exist_ok=True)
open(R+'js/tesla-shape.js','w').write("// The shape of the two Teslas, made by tools/cars/make.py. Each: counts, points, directions, picture spots, triangles (one half of the car).\n'use strict';\nwindow.TESLA_SHAPE = {\n"+''.join(f"  {k}: '{base64.b64encode(open(f'out/{k}.bin','rb').read()).decode()}',\n" for k in('model3','modely'))+'};\n')
for k in('model3','modely'): shutil.copy(f'out/{k}.webp',R+f'cars/{k}.webp')
