const icon=n=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85">'+icons[n]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const modal=$('dialog'),body=$('#body'),header=$('#modalHead')
let saved=new Set(),savedKey='neuroAtlas.favorites.v1',timer,filter=-1,favorites=false
try{saved=new Set(JSON.parse(localStorage.getItem(savedKey)||'[]'))}catch{}
const dot=d=>'<span class="dot" style="--c:'+shade(d.id)+'"></span>'
const row=d=>'<button class="row" data-go="'+d.id+'">'+dot(d)+'<span>'+d.cn+'<small>'+d.en+'</small></span>'+icon('chevron-right')+'</button>'
function toast(str){clearTimeout(timer);$('#toast').textContent=str;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2500)}
function chooseCategory(i){let a=all.find(d=>d.cat===i);if(i===selected.cat)openIndex(i);else select(a.id)}
function select(id,keep=false){
 let item=data[id];if(!item||!item.cn)return
 if(modal.open)modal.close()
 let last=selected
 selected=item
 if(!keep||item.cat!==last.cat||(view===1&&autoView(item)===2)||(view===2&&autoView(item)!==2)){view=autoView(item);resetAngle()}
 if(keep&&autoView(item)!==view&&item.cat===0&&view===0){view=autoView(item);resetAngle()}
 history.replaceState(null,'','#'+id)
 refresh();paint();$('#detail').scrollTop=0
 if(innerWidth<=880)window.scrollTo(0,0)
 if(document.body.classList.contains('focus'))toast(item.cn+' · '+item.en)
}
function controls(){
 $('#category').innerHTML=cats.map((label,i)=>'<button data-cat="'+i+'" class="'+(i===selected.cat?'on':'')+'">'+icon(['brain','waypoints','route','compass'][i])+label+'</button>').join('')
 $('#label').innerHTML=icon(labels?'eye':'eye-off')+'标签'
 $('#label').className=labels?'on':''
 $('#label').setAttribute('aria-label',labels?'隐藏标签':'显示标签')
 $('#label').setAttribute('aria-pressed',labels)
 $('#views').innerHTML=selected.cat?'<button class="on" data-action="browse">'+icon('list')+cats[selected.cat]+'目录</button>':['整体','内侧','深部'].map((n,i)=>'<button data-view="'+i+'" class="'+(i===view?'on':'')+'">'+icon(['box','columns-2','layers'][i])+n+'</button>').join('')
}
function refresh(){
 controls()
 let d=selected,mark=saved.has(d.id),fs=d.id==='fr'?['target','hand','messages-square']:d.cat===3?['axis-3d','move-3d','compass']:['focus','activity','puzzle']
 let kind=d.cat===3?'方位辨析':d.id==='mirror'?'如何理解':'主要功能'
 let note=['彩色区域为近似范围。部分深部结构会透视显示。','圆点透视标出部分代表区域。虚线表示功能关联，不能据此推断直接的纤维连接。','圆点透视标出代表性节点。实线简化了路径，实际纤维的走向更复杂。','方向以模型本身为参照，旋转模型可从不同角度观察。'][d.cat]
 if(d.id==='mirror')note='圆点表示研究常涉及的脑区，无法在这个尺度定位单个神经元。'
 $('#detail').innerHTML='<div class="title">'+dot(d)+'<div><h1>'+d.cn+'</h1><small>'+d.en+'</small></div><button data-action="save" class="save '+(mark?'saved':'')+'" aria-label="'+(mark?'取消收藏':'收藏当前词条')+'" aria-pressed="'+mark+'">'+icon('bookmark')+'</button></div><p class="desc">'+d.desc+'</p>'+(d.cat?'<p class="note">'+note+'</p>':'')+'<h2 class="section">'+icon('activity')+kind+'</h2><div>'+d.features.map(([a,b],i)=>'<div class="feature"><span>'+icon(fs[i])+'</span><div><strong>'+a+'</strong><small>'+b+'</small></div></div>').join('')+'</div><h2 class="section">'+icon('waypoints')+(d.cat?'相关词条':'相关脑区与概念')+'</h2><div class="related">'+d.rel.map(k=>row(data[k])).join('')+'</div><div class="example"><b>'+icon('lightbulb')+'生活中的例子</b>'+d.example+'</div>'+(!d.cat?'<p class="note">'+note+'</p>':'')
 let items=all.filter(i=>i.cat===d.cat),idx=items.indexOf(d)
 $('footer').innerHTML='<button data-go="'+items[(idx+items.length-1)%items.length].id+'">'+icon('chevron-left')+'上一个</button><button class="browse" data-action="browse">'+icon('list')+'全部'+['脑区','网络','回路','方位'][d.cat]+'</button><button data-go="'+items[(idx+1)%items.length].id+'">下一个'+icon('chevron-right')+'</button>'
}
function show(title,extra=''){
 header.innerHTML='<div class="headrow"><h2 id="dlgTitle">'+title+'</h2><button data-action="close" aria-label="关闭">'+icon('x')+'</button></div>'+extra
 modal.setAttribute('aria-labelledby','dlgTitle')
 if(!modal.open)modal.showModal()
 body.scrollTop=0
}
const aliases={pfc:'前额叶 前额皮质',cing:'扣带回 扣带皮质',acc:'前扣带回 背侧前扣带 dacc',pcc:'后扣带回',sn:'突显网络 凸显网络',dmn:'默认网络 缺省模式网络 走神',mirror:'镜像神经元系统 动作观察网络 mirror neuron system mns',accloop:'扣带环路 扣带回路',cb:'扣带纤维束',fr:'额叶',s1:'体感皮层 中央后回',motor:'中央前回',basal:'基底神经节',broca:'布洛卡区',wer:'威尔尼克区',dv:'背腹侧 腹背侧',ventral:'腹侧通路',dorsal:'背侧通路',ap:'前后 吻尾',medial:'内外',hip:'海马体'}
function openIndex(i=-1,f=false){
 favorites=f;filter=i
 show(f?'我的收藏':'术语索引','<label class="input">'+icon('search')+'<input id="q" type="search" autocomplete="off" placeholder="搜索中文、英文、缩写或功能"></label><div class="filter"></div>')
 $('#q').oninput=results;results();$('#q').focus({preventScroll:true})
}
function results(){
 $('.filter').innerHTML=['全部',...cats].map((n,i)=>'<button data-filter="'+(i-1)+'" class="'+(filter===i-1?'on':'')+'">'+n+'</button>').join('')
 let text=$('#q').value.toLowerCase().trim().split(/\s+/),last='',html=''
 let matches=all.filter(d=>(!favorites||saved.has(d.id))&&(filter===-1||d.cat===filter)&&text.every(q=>[d.cn,d.en,d.desc,d.group,...d.features.flat(),aliases[d.id]||''].join(' ').toLowerCase().includes(q)))
 for(let d of matches){
 if(d.group!==last){last=d.group;html+='<h3>'+last+'</h3>'}
 html+=row(d)
 }
 body.innerHTML=html||'<p>'+(favorites&&!saved.size?'还没有收藏。点词条标题旁的书签，即可保存在当前浏览器。':'没有匹配的词条，试试“海马”“DMN”或“记忆”。')+'</p>'
 body.scrollTop=0
}
function help(){
 show('使用指南与资料来源')
 body.innerHTML=`<h3>从六个大区开始</h3><p>拖动旋转，用滚轮或双指缩放，点击颜色或标签查看详情。选择「内侧」会移去左侧大脑半球，选「深部」可观察皮层下结构。按方向键也可以旋转聚焦的模型。</p>
 <h3>找到一个概念</h3><p>按 / 搜索，或通过「术语索引」浏览全部 ${all.length} 个词条。再次点当前分类可展开其目录。点右上角书签可查看本机浏览器中保存的收藏。专注模式下按 Esc 可退出。</p>
 <h3>怎样理解标注</h3><p>脑区通常参与多种任务，一项任务也依赖多个区域。高亮用于教学定位，较深或被遮挡的区域可能透视显示。网络节点仅选取部分代表位置，常只示范一侧。虚线表示功能相关，实线表示简化路径或方位关系。它们都不是个人脑扫描或实测纤维追踪。</p>
 <h3>模型与数据</h3><p>大脑表面采用 BrainSpace 的 fsaverage5 pial 标准曲面（FreeSurfer 平均脑），经平滑、扩张和光照处理。按 AtlasReader 提供的 AAL 分区（Tzourio-Mazoyer 等，2002；Rolls 等，2015）就近映射皮层，重建部分深部结构及小脑。脑干、胼胝体、伏隔核、下丘脑和小脑细纹为示意造型。功能区边界为近似示意，尤其是前额叶、语言区及扣带亚区。仅供学习。</p>
 <a href="https://brainspace.readthedocs.io/en/latest/" target="_blank" rel="noopener">BrainSpace · fsaverage5</a><a href="https://github.com/miykael/atlasreader/tree/master/atlasreader/data" target="_blank" rel="noopener">AtlasReader · 图谱来源与许可</a>
 <h3>延伸阅读</h3>`+[
 ['美国国立神经疾病与卒中研究所 · 认识大脑','https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-know-your-brain'],
 ['NCBI · 脑干解剖','https://www.ncbi.nlm.nih.gov/books/NBK544297/'],['NCBI · 基底节','https://www.ncbi.nlm.nih.gov/books/NBK537141/'],
 ['前额叶连接与扣带皮层','8617085'],['默认、背侧注意和额顶控制网络','3816715'],['岛叶与显著性网络','2899886'],['额叶与皮层下回路','3181854'],['帕佩兹环路的现代修订','10164017'],['视觉双通路与动作','4172067'],['镜像系统的人类研究与证据边界','6173305']
 ].map(([n,l])=>'<a target="_blank" rel="noopener" href="'+(l.startsWith('https')?l:'https://pmc.ncbi.nlm.nih.gov/articles/PMC'+l+'/')+'">'+n+'</a>').join('')+'<h3>许可与实现</h3><p>本项目使用自编的三维渲染器，模型及本站原创代码按 GPL v3 发布，第三方材料遵循各自许可。</p><a href="model.py">模型生成脚本</a><a href="GPL.txt">GNU GPL v3</a><a href="BrainSpace.txt">BrainSpace 许可</a><a href="Lucide.txt">Lucide 图标许可</a>'
}
let questions=[],qi=0,score=0
function shuffle(items){let a=[...items];for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function quiz(){
 questions=shuffle(all.filter(d=>d.cat!==3)).slice(0,5);qi=score=0;question()
}
function question(){
 show('知识自测')
 if(qi===questions.length){body.innerHTML='<h3>本轮答对 '+score+' / 5 题</h3><p>点击词条回到图谱复习。</p>'+questions.map(row).join('')+'<button class="primary" data-action="quiz">再来一轮</button>';return}
 let d=questions[qi],choices=shuffle([d,...shuffle(all.filter(a=>a.cat===d.cat&&a.id!==d.id)).slice(0,3)])
 body.innerHTML='<p>第 '+(qi+1)+' / 5 题</p><p class="question">哪个词条对应 '+d.en+'？</p>'+choices.map(i=>'<button class="option" data-answer="'+i.id+'">'+i.cn+'</button>').join('')+'<div id="feedback"></div>'
}
function answer(id){
 let d=questions[qi],correct=id===d.id
 if(correct)score++
 for(let b of document.querySelectorAll('.option')){b.disabled=true;if(b.dataset.answer===d.id)b.classList.add('right');else if(b.dataset.answer===id)b.classList.add('wrong')}
 $('#feedback').innerHTML='<p><strong>'+(correct?'答对了！':'正确答案是'+d.cn+'。')+'</strong>'+d.desc+'</p><button class="primary" data-action="next">'+(qi===4?'查看结果':'下一题')+'</button>'
 $('#feedback').scrollIntoView({block:'nearest'})
}
function focusMode(){
 let on=document.body.classList.toggle('focus');$('#expand').innerHTML=icon(on?'minimize':'maximize')
 $('#expand').title=on?'退出专注模式':'专注模式';$('#expand').setAttribute('aria-label',$('#expand').title);paint()
}
const actions={
 index:()=>openIndex(),search:()=>openIndex(),saved:()=>openIndex(-1,true),browse:()=>openIndex(selected.cat),close:()=>modal.close(),help,quiz,next:()=>{qi++;question()},
 label:()=>{labels=!labels;controls();paint()},plus:()=>changeZoom(zoom+.15),minus:()=>changeZoom(zoom-.15),reset:resetAngle,expand:focusMode,
 save:()=>{let id=selected.id;if(saved.has(id))saved.delete(id);else saved.add(id)
 try{localStorage.setItem(savedKey,JSON.stringify([...saved]));toast(saved.has(id)?'已收藏「'+selected.cn+'」':'已取消收藏')}catch{toast('浏览器限制了存储，收藏仅在当前页面有效')}refresh()}
}
const explain={额眼区:'参与主动眼动和空间注意。',顶内沟:'参与空间注意、数量加工和动作引导。',颞顶交界区:'参与注意重新定向等过程。',腹侧额叶:'参与检测与任务有关的意外信息。',腹侧运动前区:'参与动作准备与动作观察。',腹侧苍白球:'接收腹侧纹状体输入，参与动机相关回路。','运动视觉区 MT':'参与分析视觉运动方向和速度。','视觉区 V4':'参与颜色和形状信息的处理。',颞下皮层:'参与复杂物体识别。'}
function explainNode(name){
 const english={'额眼区':'Frontal eye field','顶内沟':'Intraparietal sulcus','颞顶交界区':'Temporoparietal junction','腹侧额叶':'Ventral frontal cortex','腹侧运动前区':'Ventral premotor cortex','腹侧苍白球':'Ventral pallidum','运动视觉区 MT':'Middle temporal visual area','视觉区 V4':'Visual area V4','颞下皮层':'Inferior temporal cortex'}
 toast(name+(english[name]?' · '+english[name]:'')+'　'+(explain[name]||selected.features.find(a=>a[0].includes(name.split(' ')[0]))?.[1]||selected.desc))
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(!b){if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}return}
 let d=b.dataset
 if(d.action)actions[d.action]()
 else if(d.go)select(d.go,b.classList.contains('tag'))
 else if(d.cat!==undefined)chooseCategory(+d.cat)
 else if(d.view!==undefined){
 let i=+d.view
 if(i!==view){select(['fr','cing','hip'][i]);view=i;resetAngle();controls()}
 else resetAngle()
 }
 else if(d.filter!==undefined){filter=+d.filter;results()}
 else if(d.answer)answer(d.answer)
 else if(d.explain)explainNode(d.explain)
})
document.addEventListener('keydown',e=>{
 if(modal.open){if(e.key==='Enter'&&e.target.id==='q')$('#body .row')?.click();return}
 if(e.key==='/'){e.preventDefault();openIndex()}
 if(e.key==='Escape'&&document.body.classList.contains('focus'))focusMode()
})
select(data[location.hash.slice(1)]?.id||'fr')
