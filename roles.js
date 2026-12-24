// Animal and two optional scene choices. Only a fictional role is shared.
export const animals=[
 ['Volpe','Fox',0],['Gufo','Owl',1],['Gatto','Cat',3],['Coniglio','Rabbit',2],
 ['Orso','Bear',1],['Procione','Raccoon',2],['Cigno','Swan',3],['Lupo','Wolf',0],
 ['Leone','Lion',3],['Cervo','Deer',1],['Pinguino','Penguin',0],['Tigre','Tiger',2]
];
export const prompts=[
 ['È mezzanotte. Cosa prendi dal guardaroba?','It’s midnight. What do you take from the cloakroom?',
  [['Una chiave senza numero','An unmarked key'],['Una foto strappata','A torn photo'],['Un megafono','A megaphone'],['Un boa di piume','A feather boa']]],
 ['Salta la luce. La tua prima mossa?','The lights go out. Your first move?',
  [['Accendo i flash di tutti','Turn on everyone’s flash'],['Ascolto chi si muove','Listen for footsteps'],['Urlo «Bacio!»','Shout “Kiss!”'],['Inizio a cantare','Start singing']]]
];
export function role(avatar,picks){
 const base=animals[avatar][2],votes=[0,0,0,0];
 votes[base]=1.1;
 for(const i of picks)if(Number.isInteger(i)&&i>=0&&i<4)votes[i]+=1.2;
 const best=Math.max(...votes);
 return [...picks,base].find(i=>votes[i]===best);
}
const hooks=[
 [['{a} ha già pronto un alibi.','{a} already has an alibi.'],['{a} ha prenotato sotto falso nome.','{a} booked under a fake name.'],['{a} ha portato un contratto da firmare.','{a} brought a contract to sign.']],
 [['{a} ha registrato tutto.','{a} recorded everything.'],['{a} ha letto il labiale di {b}.','{a} can lip-read what {b} said.'],['{a} ha le prove in una busta.','{a} has the evidence in an envelope.']],
 [['{a} ha scommesso 50 franchi con {b}.','{a} made a 50-franc bet with {b}.'],['{a} ha già chiamato la stampa.','{a} already called the press.'],['{a} ha portato una gallina.','{a} brought a chicken.']],
 [['{a} ha preso il microfono.','{a} grabbed the mic.'],['{a} ha organizzato una diretta.','{a} arranged a livestream.'],['{a} esige un ingresso con la nebbia.','{a} demands a fog machine for the entrance.']]
];
const scripts={
 fun:[['{b} deve spiegare perché c’è una renna in ascensore. Che dice?','{b} has to explain the reindeer in the lift. What’s the excuse?'],
 ['È il nuovo portiere','That’s the new concierge'],['Aveva freddo','It was cold'],['Ha premuto lei il 4','It pressed 4 itself'],['Non parlo senza avvocato','Call my lawyer']],
 deep:[['{b} riceve una busta con i pensieri di tutti. Cosa ne fa?','{b} gets an envelope of everyone’s thoughts. What happens next?'],
 ['Legge solo i complimenti','Reads only the compliments'],['La vende al miglior offerente','Sells it at auction'],['La brucia davanti a tutti','Burns it in public'],['Finge di averla già letta','Pretends to have read it']],
 hot:[['{b} deve spiegare un «mi manchi» mandato alle 3. A chi era destinato?','{b} must explain a 3 a.m. “I miss you”. Who was it for?'],
 ['Alla persona qui accanto','Someone at this table'],['Al kebabbaro','The kebab guy'],['Alla dignità perduta','Their lost dignity'],['Al contatto «Idraulico 2»','The contact saved as “Plumber 2”']],
 shame:[['{b} entra alla cena aziendale sbagliata. Come finisce?','{b} walks into the wrong office party. How does it end?'],
 ['Ottiene un aumento','Gets a raise'],['Licenzia il direttore','Fires the boss'],['Piange durante il brindisi','Cries during the toast'],['Organizza la prossima cena','Plans the next party']]
};
export function scene(category,a,b,players,n){
 const script=scripts[category],person=players[a],hook=hooks[person.role??animals[person.avatar||0][2]][n%3];
 const line=i=>(hook[i]+' '+script[0][i]).replace(/\{([ab])\}/g,(_,k)=>players[k==='a'?a:b].name);
 return {type:'social',text:line(0),textEN:line(1),options:script.slice(1).map(x=>x[0]),optionsEN:script.slice(1).map(x=>x[1]),featured:a};
}
