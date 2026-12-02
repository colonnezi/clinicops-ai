import {analyzeIntent} from './intent.js';
import {MODEL} from './semantic.js';
export function chooseHybridSources(question,ranked){
  const intent=analyzeIntent(question);
  if(['negated','unsupported','ambiguous'].includes(intent.status))return {sources:[],method:'hybrid',reason:intent.status,intent};
  const candidates=ranked.map(doc=>{
    const lexical=intent.ranked.find(item=>item.id===doc.id)?.score||0;
    return {...doc,hybridScore:doc.score+Math.min(lexical,4)*0.015};
  }).sort((a,b)=>b.hybridScore-a.hybridScore);
  if(intent.status==='strong'){
    const doc=candidates.find(item=>item.id===intent.id);
    // Uma relação explícita corrige o ranking, mas ainda exige apoio semântico.
    if(doc && doc.inScope!==false && doc.score>=0.78)return {sources:[doc],method:'hybrid',reason:'action-object',intent};
    return {sources:[],method:'hybrid',reason:'semantic-disagreement',intent};
  }
  const [first,second]=candidates;
  if(!first||first.inScope===false||first.score<MODEL.minScore||(second&&first.hybridScore-second.hybridScore<MODEL.minMargin))return {sources:[],method:'hybrid',reason:'insufficient-match',intent};
  return {sources:[first],method:'hybrid',reason:'combined-ranking',intent};
}
