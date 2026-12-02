// Scores de similaridade não representam probabilidade de acerto.
export const MODEL = Object.freeze({
  id: 'Xenova/multilingual-e5-small',
  revision: '761b726dd34fb83930e26aab4e9ac3899aa1fa78',
  runtime: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js',
  dtype: 'q8',
  minScore: 0.82,
  minMargin: 0.005,
});
// Exemplos de assuntos que a base desta PoC não cobre. Também passam pelo modelo.
export const outOfScope = [
  {id:'OUT-PARK',inScope:false,title:'Estacionamento e transporte',text:'Vagas, descontos, preço e pagamento de estacionamento, transporte e trajeto até a clínica.'},
  {id:'OUT-FOOD',inScope:false,title:'Culinária',text:'Receitas de bolos, ingredientes e preparo de refeições.'},
  {id:'OUT-SCIENCE',inScope:false,title:'Ciência e astronomia',text:'Fusão nuclear, planetas, estrelas e fenômenos físicos.'},
  {id:'OUT-OTHER',inScope:false,title:'Assuntos pessoais e entretenimento',text:'Viagens, esportes, jogos, política e recomendações de lazer.'},
];
export function rankSources(query, vectors, documents) {
  if (!query.length || vectors.length !== documents.length) throw new Error('Vetores incompatíveis.');
  return documents.map((doc,i)=>{
    if(vectors[i].length!==query.length)throw new Error('Dimensão de vetor incompatível.');
    const score=vectors[i].reduce((sum,value,index)=>sum+value*query[index],0);
    if(!Number.isFinite(score))throw new Error('Vetor inválido.');
    return {...doc,score};
  }).sort((a,b)=>b.score-a.score);
}
export function chooseSource(ranked) {
  if(!ranked.length)return [];
  const [first,second]=ranked;
  if(first.inScope===false || first.score<MODEL.minScore || (second && first.score-second.score<MODEL.minMargin))return [];
  return [first];
}
