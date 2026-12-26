"""Build the teaching mesh. See README for input sources. GPL-3.0."""
import numpy as np, nibabel as nb, trimesh as tm, sys
from pathlib import Path
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from trimesh.ray.ray_pyembree import RayMeshIntersector
root=Path(sys.argv[1])
a=nb.load(root/'atlasreader/data/atlases/atlas_aal.nii.gz')
d=np.asarray(a.dataobj).astype(int)//10
meshes=[]
def smooth(m,n=3):
 tm.smoothing.filter_taubin(m,lamb=.53,nu=.51,iterations=n)
 return m
def iso(w,s=1.05,aff=None):
 field=nd.gaussian_filter(np.pad(w.astype(float),4),s)
 v,f,*_=marching_cubes(field,level=min(field.max()*.62,.45))
 v=v-4
 if aff is not None:v=nb.affines.apply_affine(aff,v)
 mesh=tm.Trimesh(v,f)
 if mesh.volume<0:mesh.invert()
 return smooth(mesh,5)
def add(m,k):
 meshes.append((m,np.broadcast_to(k,len(m.faces)).copy()))
def ell(p,r,lab):
 m=tm.creation.icosphere(subdivisions=3)
 m.vertices=m.vertices*r+p
 add(m,lab)
for h in 'lr':
 v,f=nb.load(root/f'brainspace/datasets/surfaces/fsa5.pial.{h}h.gii').agg_data()
 m=tm.Trimesh(v,f,process=False).subdivide()
 smooth(m,5)
 m.vertices+=m.vertex_normals*.58
 smooth(m,3)
 f=m.faces
 # Match the surface to nearby cerebral cortical labels only
 pos=np.argwhere((d>=200)&(d<900)&~np.isin(d,[410,420,700,701,702,710]))
 pts=nb.affines.apply_affine(a.affine,pos)
 ix=cKDTree(pts).query(m.vertices,k=7)[1]
 lab=d[tuple(pos.T)][ix]
 vlab=np.array([np.bincount(j).argmax() for j in lab])
 # Smooth labels along the sheet, preserving folds
 neigh=m.vertex_neighbors
 for _ in range(5):
  vlab=np.array([np.bincount([vlab[i],*vlab[j]]).argmax() for i,j in enumerate(neigh)])
 k=np.sort(vlab[f],axis=1)[:,1]
 x,y,z=m.triangles_center.T
 k[(k==640)&(y>-26)]=200
 k[(k==640)]=600
 k[(k==233)&(y<-13)]=600
 k[(k==233)]=230
 k[(k==401)&(y<-21)]=402
 k[(k==401)&(y>12)]=400
 k[(k==210)&(abs(x)<12)&(y>7)]=260
 add(m,k)
for k in [410,420,700,701,702,710,900]:
 m=iso(d>=900 if k==900 else d==k,.78 if k!=900 else 1.06,a.affine)
 if k==900:
  # Add fine, schematic transverse folia
  m=tm.remesh.subdivide_to_size(m.vertices,m.faces,1.8,max_iter=5)
  m=tm.Trimesh(*m)
  x,y,z=m.vertices.T
  wave=(z+.15*y+.004*(y+55)**2+.004*x*x+.48*np.sin(x*.38+y*.23))*2.05
  m.vertices+=m.vertex_normals*(.43*np.sin(wave)+.51*np.sin(wave*.27))[:,None]
 add(m,k)
for side in [-1,1]:
 ell([side*9,11,-7],[6,7,5],703)
ell([0,-5,-10],[7,8,6],704)
# Brainstem: a tapered tube with a ventral pontine bulge
x,y,z=np.mgrid[-25:26,-60:8,-79:7]
def interp(v):return PchipInterpolator([-76,-69,-52,-42,-35,-28,-21,-13,0,5],v)(z)
r=interp([6,7,9,11,16,18,14,13,11,6])
cy=interp([-41,-39,-34,-32,-29,-28,-27,-23,-17,-17])
m=iso(((x/r)**2+((y-cy)/(r*.91))**2<1)&(z>-75)&(z<4),1.15)
m.vertices+=[-25,-60,-79]
add(m,np.select([m.triangles_center[:,2]>-19,m.triangles_center[:,2]>-41],[950,951],952))
# Approximate midsagittal corpus callosum
x,y,z=np.mgrid[-14:15,-50:40,-10:41]
path=np.array([[16,2],[23,5],[26,12],[24,17],[17,21],[6,23],[-8,24],[-20,24],[-31,22],[-36,18],[-35,14]])
ds=cKDTree(PchipInterpolator(range(len(path)),path)(np.arange(0,len(path)-1,.08))).query(np.array([y.ravel(),z.ravel()]).T)[0].reshape(x.shape)
m=iso((x/10)**2+(ds/(3.5+1.5*(np.abs(y+5)>24)))**2<1,.9)
m.vertices+=[-14,-50,-10]
add(m,960)
out=open(Path(__file__).parent/'atlas.bin','wb')
for i,(m,k) in enumerate(meshes):
 v=np.array(m.vertices);norm=np.array(m.vertex_normals);f=m.faces
 ao=np.ones(len(v))
 if i<2 or (k==900).all():
  ray=RayMeshIntersector(m)
  total=0;occ=0
  for j in range(100):
   u=(j+.5)/50-1;t=j*2.399963
   l=np.array([np.cos(t)*np.sqrt(1-u*u),np.sin(t)*np.sqrt(1-u*u),u])
   co=np.maximum(0,(norm*l).sum(axis=1))
   hit=ray.intersects_any(v+norm*.12,np.tile(l,(len(v),1)))
   occ=occ+hit*co
   total=total+co
  ao=np.clip(1-occ/total,0,1)
 print(i,len(v),len(f),ao.mean(),np.unique(k),flush=True)
 np.array([len(v),len(f)],'<u4').tofile(out)
 np.rint(v*250).astype('<i2').tofile(out)
 np.rint(np.column_stack([norm,ao])*127).astype('i1').tofile(out)
 np.column_stack([f,k]).astype('<u4' if len(v)>65535 else '<u2').tofile(out)
out.close()
