"""Create a low-resolution copy for interactive rotation. GPL-3.0."""
import numpy as np, trimesh as tm
from scipy.spatial import cKDTree
from pathlib import Path
root=Path(__file__).parent
f=open(root/'atlas.bin','rb')
dest=open(root/'motion.bin','wb')
for i in range(14):
 n,m=np.fromfile(f,'<u4',2)
 v=np.fromfile(f,'<i2',n*3).reshape(-1,3)/250
 nt=np.fromfile(f,'i1',n*4).reshape(-1,4)
 faces=np.fromfile(f,'<u2',m*4).reshape(-1,4)
 mesh=tm.Trimesh(v,faces[:,:3],process=False)
 small=mesh.simplify_quadric_decimation(face_count=int(m*(.105 if i<2 else .078 if i==8 else .16)))
 points=small.vertices
 labs=faces[cKDTree(mesh.triangles_center).query(small.triangles_center)[1],3]
 occ=nt[cKDTree(v).query(points,k=3)[1],3].mean(axis=1)
 np.array([len(points),len(labs)],'<u4').tofile(dest)
 np.rint(points*250).astype('<i2').tofile(dest)
 np.rint(np.column_stack([small.vertex_normals*127,occ])).astype('i1').tofile(dest)
 np.column_stack([small.faces,labs]).astype('<u2').tofile(dest)
dest.close()
