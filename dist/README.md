# NeuroAtlas 大脑交互图谱

这是一个独立的静态网站，包含 63 个中英双语学习词条及三维脑模型。渲染器使用原生 JavaScript 和 Canvas 2D，按三角面投影、深度缓冲和像素拾取绘制三维曲面。无需构建，无需外部 CDN、API 密钥或登录。收藏保存在本浏览器当前站点的 localStorage 中。

## 本地运行

在含有 index.html 的目录运行 `python -m http.server 8080 --bind 127.0.0.1`，然后打开 http://127.0.0.1:8080/ 。浏览器可能阻止直接双击 HTML 时读取二进制模型。请保留两个 .bin 文件。

## GitHub Pages

将解压后的目录内容提交到一个用于该站点的 GitHub 仓库根目录。确保 index.html 和 atlas.bin 位于同一级。在 Settings → Pages 选择 Deploy from a branch，指定目标分支和 /(root)。本站所有资源使用相对路径，支持部署在仓库名对应的子路径下。仓库可见性与网站访问权限请按需选择。

## 使用

- 拖动、滚轮和双指缩放控制视角。点标签或表面切换词条。点击当前分类或下方目录按钮浏览列表。
- / 打开搜索。示例链接包括 #dlpfc、#cing、#accloop、#mirror、#dmn 和 #dv。
- 按 Esc 退出专注模式。进入术语索引后输入缩写，按回车打开第一项。
- 词条与功能描述在 data.js，渲染和三维标记在 brain.js，交互及参考阅读在 ui.js。站内问号按钮打开指南和文献链接。

## 几何数据和限制

- BrainSpace 0.3.0 提供 FreeSurfer fsaverage5 左右半球 pial 曲面。参见 [BrainSpace](https://brainspace.readthedocs.io/) 与 [FreeSurfer](https://surfer.nmr.mgh.harvard.edu/fswiki/FsAverage)。
- AtlasReader 0.3.2 中的 AAL 标签用于区域近似、亚皮层和小脑重建。参见 [AtlasReader 数据来源和条款](https://github.com/miykael/atlasreader/tree/master/atlasreader/data) 以及 [AAL](https://www.gin.cnrs.fr/en/tools/aal/)。参考 Tzourio-Mazoyer 等，NeuroImage 2002，doi:10.1006/nimg.2001.0978；Rolls 等，NeuroImage 2015，doi:10.1016/j.neuroimage.2015.07.075。
- 跨模板近邻映射、几何光顺和示意性分组会产生偏差。模型未进行个体化配准。小脑细纹、脑干、胼胝体、下丘脑、伏隔核、功能分区和回路连线仅作教学示意。网络节点是近似的代表位置，不能用于测量、诊断或手术定位。
- atlas.bin 与 motion.bin 已包含在项目中。若需重新生成，使用 Python 3.12 并安装 numpy scipy nibabel trimesh scikit-image embreex rtree fast-simplification。通过 `pip download --no-deps brainspace==0.3.0 atlasreader==0.3.2` 取得两个 wheel，将它们按 ZIP 格式解压到同一输入目录并保留目录结构。然后运行 `python model.py 输入目录` 和 `python compact.py`。所需源文件为 brainspace/datasets/surfaces/fsa5.pial.{lh,rh}.gii 和 atlasreader/data/atlases/atlas_aal.nii.gz。
- 原创代码和模型加工脚本使用 GNU GPL v3，许可全文见 GPL.txt。第三方输入和图标保留原条款，见 BrainSpace.txt、Lucide.txt 和上述图谱来源。模型经细分、表面平滑、邻域分区投影、光照烘焙及简化等处理。
