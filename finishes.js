// Every finish the page can show, and the ready-made options.
// k: how the picture is drawn (see TEXTURE_GLSL in engine.js). S: real size of one picture in metres.
// r: roughness, m: metalness, b: bump height in metres.
const FIN = {
  // painted fronts
  white:{n:'White',c:'#f1efe9',r:.5}, cream:{n:'Cream',c:'#e8dcc4',r:.5}, cashmere:{n:'Cashmere',c:'#cbbba6',r:.5},
  lightgrey:{n:'Light grey',c:'#c8c7c3',r:.5}, greige:{n:'Greige',c:'#a59d8f',r:.5}, graphite:{n:'Graphite',c:'#3f4042',r:.48},
  black:{n:'Black',c:'#222222',r:.48}, sage:{n:'Sage',c:'#93a18a',r:.5}, olive:{n:'Olive',c:'#62664a',r:.5},
  forest:{n:'Forest green',c:'#2f4539',r:.48}, dusty:{n:'Dusty blue',c:'#6d8799',r:.5}, navy:{n:'Navy',c:'#27384e',r:.48},
  clay:{n:'Clay',c:'#b26d50',r:.5}, butter:{n:'Butter yellow',c:'#ebd38d',r:.5}, plum:{n:'Plum',c:'#5d2f39',r:.48},
  // veneers
  ash:{n:'Pale ash',k:0,c:'#dcc7a6',d:'#c6aa82',e:'#a98c66',S:[2.4,3],r:.5},
  oak:{n:'Natural oak',k:0,c:'#cda878',d:'#b18656',e:'#866039',S:[2.4,3],r:.5},
  smoked:{n:'Smoked oak',k:0,c:'#7d5f47',d:'#5f4532',e:'#38271b',S:[2.4,3],r:.5},
  walnut:{n:'Walnut',k:0,c:'#7f5a42',d:'#573929',e:'#301f16',S:[2.4,3],r:.46},
  blackoak:{n:'Black oak',k:0,c:'#3a3532',d:'#2a2624',e:'#141211',S:[2.4,3],r:.5},
  // stone and worktops
  drawn:{n:'Beige stone, as drawn',k:1,c:'#e6dcd3',d:'#cdb9ab',e:'#b98d5f',S:[3,3],r:.3,v:.35},
  calacatta:{n:'White marble',k:1,c:'#f0eeea',d:'#a9a49d',e:'#b59a6e',S:[3,3],r:.2,v:1},
  quartz:{n:'White quartz',k:4,c:'#efede8',d:'#e3e0d9',S:[3,3],r:.3},
  travertine:{n:'Travertine',k:2,c:'#dccbb0',d:'#c0a582',e:'#8d7253',S:[3,3],r:.42,b:.0008},
  nero:{n:'Black marble',k:1,c:'#1e1e20',d:'#c9c4ba',e:'#8a7a5e',S:[3,3],r:.2,v:.8},
  verde:{n:'Green marble',k:1,c:'#2d4a3e',d:'#a9c0ae',e:'#14251e',S:[3,3],r:.2,v:.9},
  terrazzo:{n:'Terrazzo',k:3,c:'#e9e4da',d:'#b56e4e',e:'#6f7a70',S:[1.5,1.5],r:.35},
  concrete:{n:'Grey concrete',k:4,c:'#a3a09a',d:'#87847e',S:[3,3],r:.6},
  block:{n:'Oak worktop',k:5,c:'#c99f6d',d:'#a97a48',e:'#7a532f',S:[3,3],r:.45},
  steel:{n:'Steel',c:'#b9b9b7',r:.34,m:1},
  // backsplash
  match:{n:'Same as countertop',ref:'counter'}, paint:{n:'Painted wall',ref:'wall'},
  zwhite:{n:'White handmade tile',k:6,c:'#efeae0',d:'#dcd3c2',e:'#c9c2b6',S:[2,2],r:.16,b:.0022},
  zgreen:{n:'Green handmade tile',k:6,c:'#6f8a70',d:'#3f5e4b',e:'#b9b5a8',S:[2,2],r:.14,b:.0022},
  zblue:{n:'Blue handmade tile',k:6,c:'#5d7f98',d:'#2e4e69',e:'#c3c1ba',S:[2,2],r:.14,b:.0022},
  kwhite:{n:'White finger tile',k:7,c:'#f1eee7',d:'#e2dcd0',e:'#b9b3a8',S:[1.98,1.8],r:.2,b:.0018},
  kblush:{n:'Blush finger tile',k:7,c:'#d9ab98',d:'#c58f7b',e:'#e4dacf',S:[1.98,1.8],r:.2,b:.0018},
  // floors
  herring:{n:'Oak herringbone',k:8,c:'#cba577',d:'#ab8152',e:'#76512f',S:[1.8,1.8],r:.5,b:.0006},
  plankl:{n:'Pale oak planks',k:9,c:'#dbc4a0',d:'#c4a67d',e:'#9c7d58',S:[2.88,3.6],r:.5,b:.0006},
  plankd:{n:'Dark oak planks',k:9,c:'#76583f',d:'#58402d',e:'#2f2016',S:[2.88,3.6],r:.48,b:.0006},
  cementf:{n:'Pale microcement',k:4,c:'#cbc8c1',d:'#b8b4ac',S:[3,3],r:.55},
  stonef:{n:'Beige stone tile',k:10,c:'#d9cfbf',d:'#c4b7a3',e:'#a89c8a',S:[2.4,2.4],r:.42,b:.001},
  slatef:{n:'Dark stone tile',k:10,c:'#5d5a56',d:'#474542',e:'#33312f',S:[2.4,2.4],r:.42,b:.001},
  terraf:{n:'Terracotta tile',k:10,c:'#bd7a59',d:'#a5623f',e:'#c9b8a4',S:[1.2,1.2],r:.55,b:.001},
  checker:{n:'Cream and blue checker',k:11,c:'#ece5d6',d:'#7089a0',e:'#b7b0a2',S:[2.4,2.4],r:.3,b:.0008},
  // walls
  wwhite:{n:'White',c:'#f0eeea',r:.9}, wwarm:{n:'Warm white',c:'#ece4d6',r:.9}, wgreige:{n:'Greige',c:'#cfc6b8',r:.9},
  wgrey:{n:'Grey',c:'#c3c4c4',r:.9}, wsage:{n:'Pale sage',c:'#c5ccba',r:.9}, wblush:{n:'Blush',c:'#e2c9bb',r:.9}, wblue:{n:'Pale blue',c:'#c3d0d8',r:.9},
  // metal
  mblack:{n:'Black',c:'#262626',r:.45,m:.4}, msteel:{n:'Steel',c:'#c3c2bf',r:.28,m:1}, mchamp:{n:'Champagne',c:'#c6b08e',r:.32,m:1}, mbrass:{n:'Brass',c:'#bf944b',r:.28,m:1},
  // appliances
  asteel:{n:'Steel',c:'#aeaeac',r:.32,m:1}, ablack:{n:'Black glass',c:'#1b1b1c',r:.16},
  // fixed parts
  carc:{c:'#e9e7e1',r:.6}, glass:{c:'#0d0e0e',r:.07}, screen:{c:'#20302b',r:.15}, iron:{c:'#1c1c1c',r:.65}, dark:{c:'#1a1918',r:.9}, bowl:{c:'#b4b5b5',r:.36,m:.55}, ceil:{c:'#f3f1ed',r:.95,fill:.42},
  lemon:{c:'#e8bd2c',r:.45}, leaf:{c:'#5c7a43',r:.6}, clayp:{c:'#b8765a',r:.8}, plate:{c:'#eee9df',r:.35}, soap:{c:'#6b4a2c',r:.2}, linen:{c:'#d8cfc0',r:.95}, led:{c:'#fff4e2',r:.6,led:1}
};
const WOOD = ['ash','oak','smoked','walnut','blackoak'];
const PAINT = ['white','cream','cashmere','lightgrey','greige','graphite','black','sage','olive','forest','dusty','navy','clay','butter','plum'];
const FRONTS = [...PAINT, ...WOOD];
const STONES = ['drawn','calacatta','quartz','travertine','nero','verde','terrazzo','concrete','block','steel'];

// What the panel lets you change. t: finish slot, l: layout choice.
const CHOICES = [
  {t:'tall',n:'Tall cabinets',of:FRONTS}, {t:'upper',n:'Upper cabinets',of:FRONTS}, {t:'base',n:'Lower cabinets',of:FRONTS}, {t:'island',n:'Peninsula',of:FRONTS},
  {t:'counter',n:'Countertop',of:STONES},
  {t:'splash',n:'Backsplash',of:['match','paint','zwhite','zgreen','zblue','kwhite','kblush','calacatta','travertine','nero','concrete','steel']},
  {t:'floor',n:'Floor',of:['herring','plankl','plankd','cementf','stonef','slatef','terraf','checker','terrazzo']},
  {t:'wall',n:'Walls',of:['wwhite','wwarm','wgreige','wgrey','wsage','wblush','wblue']},
  {t:'metal',n:'Handle rail and tap',of:['mblack','msteel','mchamp','mbrass']},
  {t:'app',n:'Oven and microwave',of:['asteel','ablack']},
  {l:'mid',n:'Above the sink',of:{cab:'Vertical doors',lift:'Lift-up front, as drawn',shelf:'Open shelves'}},
  {l:'nook',n:'Cabinet by the oven',of:{full:'Full height, as drawn',open:'Open below'}},
  {l:'pen',n:'Peninsula layout',of:{drawn:'As drawn',bar:'Longer, with two stools',none:'No peninsula'}}
];
const PRESETS = [
  {id:'as-drawn',n:'As drawn',a:'Your cabinet maker’s design in light grey and beige stone, with two changes: vertical doors above the sink, and the sink closer to the fridge.',
   tall:'lightgrey',upper:'lightgrey',base:'lightgrey',island:'lightgrey',counter:'drawn',splash:'paint',floor:'cementf',wall:'wwhite',metal:'mblack',app:'asteel',mid:'cab',nook:'full',pen:'drawn'},
  {id:'oak-and-marble',n:'Oak and marble',a:'Oak on the tall cabinets, everything else white, and one white marble for the countertop and the wall behind it.',
   tall:'oak',upper:'white',base:'white',island:'oak',counter:'calacatta',splash:'match',floor:'stonef',wall:'wwhite',metal:'mchamp',app:'ablack',mid:'cab',nook:'full',pen:'drawn'},
  {id:'sage-and-cream',n:'Sage and cream',a:'Sage below, cream above, handmade tile and brass over an oak herringbone floor.',
   tall:'cream',upper:'cream',base:'sage',island:'sage',counter:'quartz',splash:'zwhite',floor:'herring',wall:'wwarm',metal:'mbrass',app:'asteel',mid:'cab',nook:'full',pen:'drawn'},
  {id:'walnut-and-black',n:'Walnut and black',a:'Walnut tall and lower cabinets, quiet greige above, black marble running up the wall.',
   tall:'walnut',upper:'greige',base:'walnut',island:'walnut',counter:'nero',splash:'match',floor:'cementf',wall:'wgreige',metal:'mblack',app:'ablack',mid:'cab',nook:'full',pen:'drawn'},
  {id:'cashmere-shelves',n:'Cashmere and oak',a:'One cashmere colour throughout, travertine, and two oak shelves in place of the cabinets above the sink.',
   tall:'cashmere',upper:'cashmere',base:'cashmere',island:'cashmere',counter:'travertine',splash:'match',floor:'plankl',wall:'wwarm',metal:'mchamp',app:'ablack',mid:'shelf',nook:'full',pen:'drawn'},
  {id:'blue-and-checker',n:'Blue and checker',a:'Dusty blue below, white above, a checker floor, and a longer peninsula with two stools.',
   tall:'white',upper:'white',base:'dusty',island:'dusty',counter:'block',splash:'kwhite',floor:'checker',wall:'wwhite',metal:'msteel',app:'asteel',mid:'cab',nook:'full',pen:'bar'}
];
