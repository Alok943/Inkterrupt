const assert=require('node:assert/strict')
const {createRequire}=require('node:module')
const path=require('node:path')
const web=path.resolve(__dirname,'../apps/web')
const load=createRequire(path.join(web,'package.json'))
const js=load('esbuild').buildSync({absWorkingDir:web,entryPoints:['src/studio/visuals/PlotVisual.tsx'],platform:'node',packages:'external',write:false,bundle:true,jsx:'automatic'}).outputFiles[0].text
const component={exports:{}}
new Function('module','require',js)(component,load)
for(const [expr,poles] of [['tan(x)',[-1.5*Math.PI,-Math.PI/2,Math.PI/2,1.5*Math.PI]],['1/sin(x)',[-Math.PI,0,Math.PI]],['x/(x^2-1)',[-1,1]],['1/x',[0]],['x^2',[]],['100*x',[]]]){
  for(const [xMin,xMax] of [[-5,5],[-3.9,4.2],[-2,2]]){
    const plot={expr,xMin,xMax,marks:[]}
    const html=load('react-dom/server').renderToStaticMarkup(load('react').createElement(component.exports.PlotVisual,{block:{kind:'plot',plot,labels:[expr],ids:['a']},disabled:true}))
    const curve=html.match(/<path d="([^"]+)"[^>]*class="bv-plot-curve"/)[1]
    const branches=curve.split('M ').slice(1).map(s=>s.split('L ').map(pair=>xMin+(Number(pair.split(' ')[0])-42)*(xMax-xMin)/380))
    assert.equal(branches.length,poles.filter(x=>x>xMin&&x<xMax).length+1,expr+' '+xMin)
    for(const xs of branches)assert(!poles.some(x=>xs[0]<x&&xs.at(-1)>x),expr+' crossed pole')
  }
}
console.log('Graph branches and pole locations passed across 18 cases')
