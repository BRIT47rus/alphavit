// Stable shelf identifiers, in the order in which the director earns them.
export const prizes=[
  ['DirectorCamera','🎥','Камера'],
  ['EditingStar','⭐','Звезда'],
  ['AuthorQuill','🪶','Перо'],
  ['Clapperboard','🎬','Хлопушка'],
  ['BrushPot','🖌️','Кисти'],
  ['MiniStage','🎭','Театр'],
  ['Firefly','✨','Искорка'],
  ['MovieCup','🏆','Кубок'],
  ['Diploma','📜','Диплом']
];

export function shelfPrizes({movies,books},career={},choice={}){
  const level=career?.v===1&&Number.isInteger(career.level)&&career.level>=0&&career.level<=6?career.level:0;
  const unlocked=[movies.length,movies.some(m=>m.length>1),books.length];
  const earned=prizes.filter((_,i)=>i<3?unlocked[i]:i<3+level).map(([id])=>id);
  // A promotion puts the latest prizes on display. Until then, keep the
  // child's arrangement across visits, even when the album order changes.
  const saved=choice?.level===level&&Array.isArray(choice.items)&&choice.items.length<=3
    ?[...new Set(choice.items.filter(id=>earned.includes(id)))]:[];
  return {level,earned,onDisplay:saved.length?saved:earned.slice(-3)};
}

export function buildPrize(id,g,box,ball){
  const gold=0xffbd30,cream=0xfff3cf,plum=0x342966,pink=0xe93865,aqua=0x1fc3bc;
  switch(id){
    case 'Clapperboard':
      box(g,plum,0,.196,0,.384,.296,.206);
      box(g,cream,0,.193,.103,.257,.038,.019);
      box(g,cream,0,.126,.103,.14,.026,.019);
      box(g,plum,0,.429,0,.385,.099,.156).rotation.z=.34;
      for(const x of [-.117,0,.117]){
        box(g,cream,x,.298,.103,.05,.083,.02).rotation.z=-.37;
        box(g,cream,x,.429+x*.353,.078,.05,.083,.02).rotation.z=.69;
      }
      ball(g,gold,-.15,.347,.105,.044);
      break;
    case 'BrushPot':
      box(g,aqua,0,.16,0,.274,.224,.247);
      box(g,plum,0,.271,0,.305,.072,.264);
      for(const i of [-1,0,1]){
        const height=i ? .508 : .575;
        box(g,gold,i*.085,.353,0,.042,.335,.04).rotation.z=-i*.34;
        ball(g,[pink,plum,aqua][i+1],i*.146,height,0,.055,.092,.057).rotation.z=-i*.34;
      }
      break;
    case 'MiniStage':
      box(g,plum,0,.256,0,.401,.413,.18);
      box(g,gold,0,.09,.04,.418,.078,.186);
      for(const side of [-1,1]){
        box(g,pink,side*.154,.262,.115,.084,.307,.093);
        ball(g,pink,side*.098,.418,.1,.11,.08,.066);
        ball(g,gold,side*.154,.25,.147,.05,.031,.04);
      }
      ball(g,gold,0,.28,.09,.076,.076,.032);
      ball(g,plum,.029,.3,.11,.062,.062,.028);
      break;
    case 'Firefly':
      for(const side of [-1,1]){
        ball(g,0x88f4f1,side*.136,.256,0,.071,.139,.054).rotation.z=-side*.59;
        box(g,plum,side*.078,.479,0,.024,.169,.028).rotation.z=-side*.53;
        ball(g,gold,side*.119,.553,0,.037);
      }
      ball(g,gold,0,.177,.04,.128,.134,.112);
      ball(g,plum,0,.359,.04,.153,.136,.123);
      ball(g,cream,0,.35,.105,.132,.102,.069);
      for(const side of [-1,1])ball(g,plum,side*.051,.362,.172,.022,.035,.02);
      break;
    case 'MovieCup':
      box(g,plum,0,.113,0,.288,.129,.218);
      box(g,gold,0,.232,0,.082,.211,.082);
      for(const side of [-1,1])ball(g,gold,side*.135,.397,0,.081,.099,.038);
      ball(g,gold,0,.406,0,.157,.157,.141);
      box(g,0xffdb72,0,.503,0,.338,.064,.253);
      ball(g,pink,0,.394,.14,.047);
      break;
    case 'Diploma':
      box(g,plum,0,.295,0,.398,.504,.124);
      box(g,gold,0,.295,.062,.367,.47,.03);
      box(g,cream,0,.295,.076,.319,.422,.024);
      for(const y of [.42,.361,.302])box(g,plum,0,y,.09,y===.42 ? .208 : .139,.022,.01);
      for(const side of [-1,1])box(g,pink,side*.042,.121,.102,.053,.155,.026).rotation.z=side*.372;
      ball(g,gold,0,.211,.117,.075,.075,.037);
      break;
  }
}
