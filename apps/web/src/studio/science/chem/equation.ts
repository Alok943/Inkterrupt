// Chemical equations as data, so every drawing and every atom count comes from the same text.
export type Term={n:number,f:string,state?:string}
export type Equation={left:Term[],right:Term[]}

/** Reads "3Fe(s) + 4H2O(g) -> Fe3O4(s) + 4H2(g)". */
export function read(text:string):Equation{
  const side=(part:string)=>part.split(' + ').map(t=>{
    const m=/^(\d*)(.+?)(?:\((s|l|g|aq)\))?$/.exec(t.trim())!
    return {n:Number(m[1]||1),f:m[2],state:m[3]}
  })
  const [left,right]=text.split('->')
  return {left:side(left),right:side(right)}
}

/** Atoms in one formula unit, brackets included. */
export function atoms(formula:string):Record<string,number>{
  const stack:Record<string,number>[]=[{}]
  for(const m of formula.matchAll(/([A-Z][a-z]?)(\d*)|(\()|\)(\d*)/g)){
    if(m[3])stack.push({})
    else if(m[1])stack[stack.length-1][m[1]]=(stack[stack.length-1][m[1]]??0)+Number(m[2]||1)
    else{const inner=stack.pop()!,outer=stack[stack.length-1];for(const [el,n] of Object.entries(inner))outer[el]=(outer[el]??0)+n*Number(m[4]||1)}
  }
  return stack[0]
}
export function total(side:Term[]){
  const out:Record<string,number>={}
  for(const {n,f} of side)for(const [el,k] of Object.entries(atoms(f)))out[el]=(out[el]??0)+n*k
  return out
}
export function balanced(eq:Equation){
  const a=total(eq.left),b=total(eq.right)
  return [...new Set([...Object.keys(a),...Object.keys(b)])].every(el=>a[el]===b[el])
}
/** The same equation with every coefficient set to 1, or to the numbers given. */
export function withCoefficients(eq:Equation,numbers?:number[]):Equation{
  let i=0
  const set=(side:Term[])=>side.map(t=>({...t,n:numbers?.[i++]??1}))
  return {left:set(eq.left),right:set(eq.right)}
}
export const formula=(f:string)=>f.replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[Number(d)])
export const term=(t:Term,states=false)=>(t.n>1?t.n:'')+formula(t.f)+(states&&t.state?`(${t.state})`:'')
export const line=(eq:Equation,states=false)=>[eq.left,eq.right].map(s=>s.map(t=>term(t,states)).join(' + ')).join(' → ')
