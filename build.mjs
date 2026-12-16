import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {calibrateVanilla} from './vanilla-calibration.mjs';
import {classifyAccessory} from './accessory-classes.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url));
const RAW=process.env.ATLAS_RAW||path.join(HERE,'source-data');
const rd=n=>JSON.parse(fs.readFileSync(path.join(RAW,n+'.json'),'utf8'));
const items=rd('items'), npcs=rd('npcs'), recipes=rd('recipes'), npcDrops=rd('npc_drops'), itemDrops=rd('item_drops'), shops=rd('shops'), groups=rd('recipe_groups'), bossList=rd('bosschecklist');
const im=new Map(items.map(i=>[i.id,i])), nm=new Map(npcs.map(n=>[n.id,n])), gm=new Map(groups.map(g=>[g.id,g]));
const TARGET=new Set(['Terraria','CalamityMod','CalamityEntropy','CalamityOverhaul','CalValEX','CatalystMod','NoxusBoss']);
const MODMETA={CalamityMod:{name:'灾厄本体',short:'灾厄',color:'#e2675a'},CalamityEntropy:{name:'灾厄熵',short:'熵',color:'#a58bdc'},CalamityOverhaul:{name:'灾厄大修',short:'大修',color:'#d7a85b'},CalValEX:{name:'灾厄虚荣',short:'虚荣',color:'#67b7c7'},CatalystMod:{name:'催化剂',short:'催化',color:'#c77db5'},NoxusBoss:{name:'灾劫 / 诸神之怒',short:'灾劫',color:'#e8c66a'}};
const stages=[{id:0,name:'启程',sub:'尚未击败 Boss',mod:'Atlas',type:'Start',weight:0,npcIds:[]}];
bossList.forEach((b,i)=>stages.push({id:i+1,name:b.name,sub:b.key,mod:b.mod,type:b.type,weight:b.progression,npcIds:b.ids,icon:null}));
const sid=k=>{const s=stages.find(x=>x.sub===k||x.sub===k.replace(/^Terraria /,'Terraria ')); if(!s) throw new Error('stage key '+k); return s.id};
const G=k=>sid(k);
const FOG=G('CalamityMod DesertScourge'), CLAM=G('CalamityMod GiantClam'), EYE=G('Terraria EyeofCthulhu'), BSS=G('CalamityOverhaul BssHead'), BLOOD=G('Terraria BloodMoon'), CRAB=G('CalamityMod Crabulon'), WOFF=G('Terraria WallofFlesh'), SKEL=G('Terraria Skeletron'), HIVE=G('CalamityMod HiveMind'), PERF=G('CalamityMod Perforators'), SLIME=G('CalamityMod SlimeGod'), CRYO=G('CalamityMod Cryogen'), TWINS=G('Terraria TheTwins'), DEST=G('Terraria TheDestroyer'), PRIME=G('Terraria SkeletronPrime'), BRIMMY=G('CalamityMod BrimstoneElemental'), CLONE=G('CalamityMod CalamitasClone'), PLANTERA=G('Terraria Plantera'), GOLEM=G('Terraria Golem'), DOG=G('CalamityMod DevourerofGods'), YHARON=G('CalamityMod Yharon'), POLTER=G('CalamityMod Polterghast'), PROV=G('CalamityMod Providence'), OLDUKE=G('CalamityMod OldDuke'), MOON=G('Terraria MoonLord'), CULTIST=G('Terraria CultistBoss'), AUREUS=G('CalamityMod AstrumAureus'), DEUS=G('CalamityMod AstrumDeus'), RAVAGER=G('CalamityMod Ravager'), PLAGUE=G('CalamityMod PlaguebringerGoliath'), LEVI=G('CalamityMod Leviathan'), AQUA=G('CalamityMod AquaticScourge'), DUKE=G('Terraria DukeFishron'), EMPRESS=G('Terraria HallowBoss'), DOOM=G('CalamityMod CeaselessVoid'), STORM=G('CalamityMod StormWeaver'), SIGNUS=G('CalamityMod Signus'), EXO=G('CalamityMod ExoMechs'), SCAL=G('CalamityMod Calamitas');
// ---------- condition parsing ----------
const norm=s=>(s||'').replace(/\[i:\d+\]/g,'[图标]').replace(/\r?\n/g,' ').trim();
const bossAliases=[];
for(const s of stages.slice(1)){ if(s.type==='Event') continue; bossAliases.push([s.name,s.id]); let k=s.sub.split(' ').pop(); const spaced=k.replace(/([a-z])([A-Z])/g,'$1 $2'); bossAliases.push([k,s.id],[spaced,s.id]); if(s.name.includes('，')) bossAliases.push([s.name.split('，')[0],s.id]); }
const manualAlias={'Old Duke':OLDUKE,'The Old Duke':OLDUKE,'月球领主':MOON,'恐惧鹦鹉螺':Math.max(WOFF, TWINS),'Dreadnautilus':Math.max(WOFF,TWINS),'亵渎天神':PROV,'普罗维登斯':PROV,'犽戎':YHARON,'史莱姆之神':SLIME,'灾厄之影':CLONE,'祟厄之影':CLONE,'三王':PRIME};
for(const [a,id] of Object.entries(manualAlias)) bossAliases.push([a,id]);
bossAliases.sort((a,b)=>b[0].length-a[0].length);
function parseCond(raw){
 const c=norm(raw); const out={gate:0,special:false,unresolved:[],raw:c};
 if(!c) return out;
 if(/这是专家模式下的掉落率/.test(c)) return out;
 if(/天顶世界|残酷世界|颠倒世界|以撒的结合/.test(c) && !/不在天顶世界|不在颠倒世界|不在残酷世界/.test(c)){out.special=true;return out;}
 if(/月相|盈凸月|亏凸月|残月|娥眉月|峨眉月|满月|新月|血月期间|灯笼夜|墓地|微光|水附近|以撒|不在地狱|仅使用/.test(c) && !/击败|After|defeated|先击败/.test(c)) return out;
 if(/困难模式/.test(c)){out.gate=Math.max(out.gate,WOFF); return out;}
 if(/全部机械三王|三个机械Boss|All Mechanical Bosses/.test(c)){out.gate=Math.max(out.gate,PRIME); return out;}
 if(/机械三王中的任意一者|任意一个机械|Any Mechanical Boss/.test(c)){out.gate=Math.max(out.gate,TWINS); return out;}
 if(/3\+ deaths to Desert Scourge/.test(c)){out.gate=Math.max(out.gate,FOG); return out;}
 if(/Mods\.Catalyst\.DropCondition\.Aureus/.test(c)){out.gate=Math.max(out.gate,AUREUS);return out;}
 if(/Archmage (is )?present/i.test(c)){out.gate=Math.max(out.gate,CRYO);return out;}
 if(/先击败灾难构造体|先击败灾祸构造体/.test(c)){out.gate=Math.max(out.gate,WOFF);return out;}
 let matched=false; for(const [a,id] of bossAliases){ if(a.length>=2 && c.includes(a)){out.gate=Math.max(out.gate,id);matched=true;break;} }
 if(!matched && /击败|defeated|Defeated|After|先击败/.test(c)){out.unresolved.push(c);}
 return out;
}
// ---------- manual gating tables ----------
// Regular (non-boss) enemy drop sources. Gated by the first world tier in which that enemy can appear.
const npcGate={}; const setNpc=(ids,id)=>ids.forEach(n=>npcGate[n]=id);
setNpc([176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198],0); // early vanilla surface/cavern spam
setNpc([29],G('Terraria GoblinArmy')); setNpc([471],Math.max(G('Terraria GoblinArmy'),WOFF)); setNpc([214],G('Terraria PirateInvasion'));
setNpc([21,22,23,24,25,26,27,28],WOFF); // moss hornets are HM
setNpc([24,45,48,62,63,64,65,66,69,103],0);
setNpc([87,101,156,268,288,289,290,316,473,474,475,476,494,495,496,497,541,586,587,625],WOFF);
setNpc([32,39],0);
setNpc([381,382,383,385,386,387,389,390,520,392,395],G('Terraria MartianMadness'));
setNpc([467],G('Terraria Eclipse'));
setNpc([876,877,878,879,880,1111],0);
setNpc([832],HIVE); setNpc([846],FOG); setNpc([852,843,942],CRYO); setNpc([703,695,696,692,963,953,952,954,965,855,968,833,826],FOG); setNpc([906],PLAGUE);
setNpc([710,965,855],WOFF); setNpc([751,749,741,742,750,746,739,745,740,754],WOFF); setNpc([1105],AUREUS); setNpc([6253],0); setNpc([842,847],0); setNpc([1106],MOON); setNpc([848],PLANTERA); setNpc([870],POLTER); setNpc([777,766,767,872,717,693,694,857,834,835,836,837,838,839,840,841,851,868],WOFF); setNpc([718,956,957],G('CalamityMod AcidRainT2')); setNpc([778,779,853,701],PROV); setNpc([1066],G('CalamityEntropy Cruiser'));
// ---------- explicit item gates (raw materials / worldgen / NPC-only acquisition) ----------
const itemGate={}; const setItem=(internal,gate,note)=>itemGate[internal]={gate,note};
// Vanilla raw progression materials
for(const n of ['Web','StoneBlock','Obsidian','Silk','RichMahogany','IceBlock','AshWood','SunplateBlock','Pumpkin','Marble','Granite','DirtBlock','ClayBlock','SandBlock','Mud','EbonstoneBlock','CrimstoneBlock','PearlstoneBlock','HellstoneBrick','Wood','Stone','Dirt','Sand','IronOre','CopperOre','LeadOre','TinOre','TungstenOre','SilverOre','GoldOre','BronzeOre','GoldBar','SilverBar','IronBar','CopperBar','LeadBar','TinBar','TungstenBar','PlatinumOre','PlatinumBar','Amber','Amethyst','Topaz','Sapphire','Emerald','Ruby','Diamond','FallenStar','Gel','RottenChunk','Vertebra','ShadowScale','TissueSample','DemoniteBar','CrimtaneBar','DemoniteOre','CrimtaneOre','Bone','Feather','Vine','Stinger','SwiftnessPotion']) setItem(n,0,'基础资源');

setItem('AncientCloth',WOFF,'困难模式地牢怪物');
setItem('BlightedGel',0,'邪恶群系枯萎史莱姆 · 困难模式前'); setItem('AzafureCircuitry',WOFF,'地狱工业电路 · 困难模式'); setItem('MysteriousCircuitry',WOFF,'军械库实验室 / 掘地者');
setItem('AstralOre',DEUS,'星神游龙后可采'); setItem('PerennialOre',PLANTERA,'世纪之花后可采'); setItem('UelibloomOre',PROV,'亵渎天神后可采'); setItem('InfernalSuevite',WOFF,'困难模式矿镐'); setItem('CryonicOre',CRYO,'极地之灵后可采');
setItem('MetanovaOre',MOON,'催化剂末期矿物'); setItem('MetanovaBar',MOON,'催化剂末期矿物'); setItem('AstraJelly',AUREUS,'星极史莱姆');
for(const [n,g] of Object.entries({CrossNecklace:WOFF,CharmofMyths:WOFF,StarVeil:WOFF,BeeCloak:WOFF,FireGauntlet:WOFF,MagicQuiver:WOFF,FrozenShield:WOFF,HolyWater:WOFF,HolyArrow:WOFF,MasterNinjaGear:PLANTERA,Tabi:PLANTERA,BlackBelt:PLANTERA,RainbowRod:TWINS,FastClock:WOFF,ShimmerBlock:MOON,UnicornHorn:WOFF,InfernoFork:PLANTERA,MagnetSphere:PLANTERA,NimbusRod:WOFF,SpectreStaff:PLANTERA,ShadowbeamStaff:PLANTERA,Gladius:0,AntlionClaw:0,PixieDust:WOFF,SpiderFang:WOFF,SpiritFlame:WOFF,SniperRifle:PLANTERA,TacticalShotgun:PLANTERA,RocketLauncher:PLANTERA,StarCloak:WOFF,Cobweb:0,BorealWood:0,ButterflyDust:PLANTERA,Shadewood:0,PalmWood:0,BurrowerController:WOFF,Ebonwood:0,CelestialShell:45,RifleScope:WOFF,Hive:0,BoneWhip:PLANTERA})) setItem(n,g,'原版装备 / 材料阶段估算');

for(const [n,g] of Object.entries({AlluringBait:0,AquaticHeart:0,SeaSpiritAmulet:FOG,Rancor:MOON,Murasama:80,GruesomeEminence:MOON,UrsaSergeant:WOFF,GacruxianMollusk:WOFF,PolarisParrotfish:WOFF,EternalBlizzard:52,WintersFury:52,AbsoluteZero:52,HeavenfallenStardisk:AUREUS,ShatteredCommunity:MOON,CindersOfLament:MOON,LiliesOfFinality:81,Metastasis:MOON,EvilSmasher:WOFF,OracleDeck:WOFF,SoulDeck:MOON,TaintedDeck:MOON})) setItem(n,g,'Wiki / 游戏内获取说明');
setNpc([54],0); setNpc([988],WOFF); setNpc([825],0);
// Hellstone keeps the runtime-derived pre-Hardmode gate.
setItem('HallowedBar',Math.min(TWINS,DEST,PRIME)+0,'机械 Boss 掉落');
setItem('LuminiteBar',MOON,'月亮领主掉落'); setItem('Luminite',MOON,'月亮领主掉落');
// vanilla town shops
const shopGate={17:0,19:0,20:0,38:0,54:SKEL,107:0,108:WOFF,124:SKEL,142:0,160:WOFF,178:Math.min(TWINS,DEST,PRIME),207:0,208:0,209:PLANTERA,227:0,228:0,229:0,353:SKEL,453:0,550:0,588:0,633:WOFF,663:0,368:0,984:CRYO,985:EYE,987:FOG,988:EYE,1012:G('CalamityEntropy Cruiser')};
// vanilla bosses / NPC shops use Chinese full names resolved by runtime; vanilla crates
for(const n of ['WoodenCrate','IronCrate','GoldenCrate','CorruptFishingCrate','CrimsonFishingCrate','DungeonFishingCrate','FloatingIslandFishingCrate','JungleFishingCrate','FrozenCrate','OasisCrate','LavaCrate','ObsidianLockbox']) setItem(n,0,'宝匣 / 探索来源');
for(const n of ['WoodenCrateHard','IronCrateHard','GoldenCrateHard','CorruptFishingCrateHard','CrimsonFishingCrateHard','DungeonFishingCrateHard','FloatingIslandFishingCrateHard','HallowedFishingCrateHard','JungleFishingCrateHard','FrozenCrateHard','OasisCrateHard','LavaCrateHard']) setItem(n,WOFF,'困难模式宝匣');
setItem('StarterBag',0,'初始礼包'); setItem('EntropyStarterBag',0,'初始礼包');
calibrateVanilla({setItem,setNpc,shopGate,G});
// ---------- collect sources ----------
const recBy=new Map(), npcBy=new Map(), contBy=new Map(), shopBy=new Map();
for(const r of recipes){ if(r.result<=0||!im.has(r.result)) continue; if(!recBy.has(r.result)) recBy.set(r.result,[]); recBy.get(r.result).push(r); }
for(const x of npcDrops) for(const d of x.drops){ if(d.rate<=0) continue; if(!npcBy.has(d.item)) npcBy.set(d.item,[]); npcBy.get(d.item).push({...d,npc:Math.abs(x.npc)}); }
for(const x of itemDrops) for(const d of x.drops){ if(d.rate<=0) continue; if(!contBy.has(d.item)) contBy.set(d.item,[]); contBy.get(d.item).push({...d,container:x.container}); }
for(const s of shops) for(const e of s.entries){ if(e.disabled) continue; if(!shopBy.has(e.item)) shopBy.set(e.item,[]); shopBy.get(e.item).push({...e,npc:Math.abs(s.npc),shop:s.name,fullName:s.fullName}); }
// ---------- earliest stage fixed point ----------
const isCand=i=>TARGET.has(i.mod)&&((i.damage>0&&!(i.ammo>0)&&!(i.pick>0||i.axe>0||i.hammer>0))||i.accessory);
const stage=new Map(items.map(i=>[i.id,(!isCand(i)&&!(recBy.has(i.id)||npcBy.has(i.id)||contBy.has(i.id)||shopBy.has(i.id)))?0:Infinity])); const est=new Map(items.map(i=>[i.id,false])); const why=new Map(items.map(i=>[i.id,{kind:'base',note:'基础 / 无前置'}]));
for(const i of items){ if(itemGate[i.internal]!==undefined){stage.set(i.id,itemGate[i.internal].gate); est.set(i.id,/估算|Wiki|催化剂/.test(itemGate[i.internal].note)); why.set(i.id,{kind:'raw',note:itemGate[i.internal].note});} }
// Manual gates are conservative lower bounds: runtime evidence may raise them, never undercut them.
const floor=new Map(); for(const i of items) if(itemGate[i.internal]!==undefined) floor.set(i.id,itemGate[i.internal].gate);
for(let iter=0;iter<30;iter++){ let changes=0;
 // recipes
 for(const r of recBy.values()) for(const q of r){ if(q.result===undefined) continue; const conds=q.conditions.map(parseCond); if(conds.some(c=>c.special)) continue; let g=Math.max(0,...conds.map(c=>c.gate)); let ok=true, ce=false; for(const req of q.ingredients){ let a=stage.get(req.item)??Infinity, ae=est.get(req.item)||false; if(req.groups?.length){ for(const gid of req.groups){ const grp=gm.get(gid); if(!grp) continue; for(const gi of grp.items){ const s=stage.get(gi)??Infinity; const e=est.get(gi)||false; if(s<a||(s===a&&!e)){a=s;ae=e;} } } } if(a===undefined||a>1000){ok=false;break;} g=Math.max(g,a); ce=ce||ae; } if(!ok||g>=1000) continue; g=Math.max(g,floor.get(q.result)||0); if(g<stage.get(q.result)||(g===stage.get(q.result)&&!ce&&est.get(q.result)&&why.get(q.result)?.kind!=='raw')){ stage.set(q.result,g); est.set(q.result,ce); why.set(q.result,{kind:'recipe',result:q.result}); changes++; } }
 // items from containers inherit container stage
 for(const [id,ds] of contBy){ for(const d of ds){ const c=im.get(d.container); if(!c) continue; const cg=stage.get(d.container); if(cg===undefined||cg>1000)continue; const conds=d.conditions.map(parseCond); if(conds.some(c=>c.special))continue; const g=Math.max(cg,...conds.map(c=>c.gate),floor.get(id)||0); if(g<stage.get(id)){stage.set(id,g);est.set(id,est.get(d.container)||false);why.set(id,{kind:'container',via:d.container});changes++;} } }
 // npc drops
 for(const [id,ds] of npcBy){ for(const d of ds){ let ng=npcGate[d.npc]; let nEst=ng!==undefined; if(ng===undefined){ const n=nm.get(d.npc); if(n&&n.friendly) continue; { let st=stages.find(s=>s.npcIds?.includes(d.npc)); if(!st && n?.internal?.includes('Spazmatism')) st=stages[TWINS]; if(!st && n?.internal?.includes('Retinazer')) st=stages[TWINS]; if(!st && n?.boss && process.env.ATLAS_VERBOSE){ console.error('UNMAPPED BOSS NPC',d.npc,n.name,n.internal); } if(st) ng=st.id; } } if(ng===undefined)continue; const conds=d.conditions.map(parseCond); if(conds.some(c=>c.special))continue; if(conds.some(c=>c.unresolved.length))continue; const g=Math.max(ng,...conds.map(c=>c.gate),floor.get(id)||0); if(g<stage.get(id)||(g===stage.get(id)&&!nEst&&est.get(id)&&why.get(id)?.kind!=='raw')){stage.set(id,g);est.set(id,nEst);why.set(id,{kind:'npc',npc:d.npc});changes++;} } }
 // shops
 for(const [id,es] of shopBy){ for(const e of es){ let g=shopGate[e.npc]??0; const conds=e.conditions.map(parseCond); if(conds.some(c=>c.special))continue; let skip=false; for(const c of conds){ if(c.unresolved.length){skip=true;break;} g=Math.max(g,c.gate); } if(skip)continue; // prerequisite items by name
  for(const raw of e.conditions){ const m=raw.match(/持有(.+?)时|背包里拥有(.+)$/); if(m){ const n=(m[1]||m[2]).trim(); const target=items.find(i=>i.name===n||i.internal===n); if(target&&target.id!==id){const s=stage.get(target.id); if(s===undefined||s>1000){skip=true;break;} g=Math.max(g,s);} } const m2=raw.match(/获得(.+?)后/); if(m2){const n=m2[1].trim(); const target=items.find(i=>i.name===n||i.internal===n); if(target&&target.id!==id){const s=stage.get(target.id); if(s!==undefined&&s<1000)g=Math.max(g,s);}} }
  if(skip)continue; g=Math.max(g,floor.get(id)||0); if(g<stage.get(id)){stage.set(id,g);est.set(id,true);why.set(id,{kind:'shop',npc:e.npc});changes++;} } }
 if(!changes) break;
}

// ================= final atlas output =================
const MOD_LABEL={Terraria:'原版',CalamityMod:'灾厄本体',CalamityEntropy:'灾厄熵',CalamityOverhaul:'灾厄大修',CalValEX:'灾厄虚荣',CatalystMod:'催化剂',NoxusBoss:'灾劫 · 诸神之怒'};
const STAGE_SHORT={'亵渎天神，普罗维登斯':'亵渎天神','重生之龙，犽戎':'犽戎','至尊女巫，灾厄':'至尊女巫'};
const stageOut=stages.map(s=>({id:s.id,name:s.name,short:STAGE_SHORT[s.name]||s.name,key:s.sub,mod:s.mod,modLabel:s.mod==='Terraria'?'原版':MOD_LABEL[s.mod]||s.mod,type:s.type,weight:s.weight,icon:'assets/bosses/'+s.id+'.png'}));
const kindOf=i=>{const w=i.damage>0&&!(i.pick>0||i.axe>0||i.hammer>0); return w?'weapon':i.accessory?'accessory':null;};
function classOf(i,kind){
 const d=(i.damageType||'').trim();
 if(kind==='accessory')return classifyAccessory({...i,kind});
 if(!d||d==='伤害')return '通用';
 if(d.includes('真近战')||d.includes('近战伤害'))return d.includes('/')?'混合':'近战';
 if(d.includes('远程伤害'))return d.includes('/')?'混合':'远程';
 if(d.includes('魔法伤害'))return d.includes('/')?'混合':'魔法';
 if(d.includes('召唤'))return '召唤'; if(d.includes('盗贼'))return '盗贼';
 if(d.includes('平均')||d.includes('全职业'))return '全职业';
 return '混合';
}
const validConds=(arr)=>arr.map(parseCond).every(c=>!c.special&&!c.unresolved.length);
const isSpecialRaw=raw=>/残酷世界专属|残酷世界限定/.test(norm(raw));
function rawSources(i){
 const out=[];
 for(const q of recBy.get(i.id)||[]){
  const conditions=(q.conditions||[]).map(norm).filter(Boolean);
  out.push({kind:'recipe',count:q.count||1,ingredients:q.ingredients.map(req=>({id:req.item,name:im.get(req.item)?.name||('物品 #'+req.item),icon:fs.existsSync(path.join(HERE,'assets/items',req.item+'.png'))?'assets/items/'+req.item+'.png':null,count:req.stack,groups:(req.groups||[]).map(gid=>gm.get(gid)?.text).filter(Boolean)})),conditions});
 }
 for(const d of npcBy.get(i.id)||[]){ const n=nm.get(d.npc); if(n?.friendly)continue; out.push({kind:'drop',actor:n?.name||('NPC #'+d.npc),chance:d.rate,min:d.min,max:d.max,conditions:(d.conditions||[]).map(norm).filter(Boolean)}); }
 for(const d of contBy.get(i.id)||[]){ const c=im.get(d.container); out.push({kind:'container',actor:c?.name||('容器 #'+d.container),chance:d.rate,min:d.min,max:d.max,conditions:(d.conditions||[]).map(norm).filter(Boolean)}); }
 for(const e of shopBy.get(i.id)||[]){ out.push({kind:'shop',actor:e.fullName||e.shop||('商人 #'+e.npc),price:e.value,conditions:(e.conditions||[]).map(norm).filter(Boolean)}); }
 const g=itemGate[i.internal]; if(g&&g.note&&!['基础资源','初始礼包'].includes(g.note)) out.push({kind:'manual',note:g.note});
 return out;
}
// Clean in-game localization markup into readable tooltip text.
const cleanTip=s=>{ let t=String(s||''); for(let k=0;k<4;k++) t=t.replace(/\[c\/[0-9a-fA-F]{6}:([^\]]*)\]/g,'$1'); t=t.replace(/\[(?:i|cbuff|cbuffplr|g|d|u)(?:[:\/][^\]]*)?\]/gi,''); t=t.replace(/\[[A-Za-z0-9_\/:\-]+\]/g,''); return t.replace(/\s+/g,' ').trim(); };
function gearStats(i,kind){ return {damage:kind==='weapon'?Number(i.damage)||0:0,defense:Number(i.defense)||0,crit:Number(i.crit)||0,knockback:Number(i.knockBack)||0,useTime:Number(i.useTime)||0,mana:Number(i.mana)||0,shootSpeed:Number(i.shootSpeed)||0,autoReuse:!!i.autoReuse,reuseDelay:Number(i.reuseDelay)||0,channel:!!i.channel}; }
const allGear=items.filter(i=>isCand(i)&&!i.vanity&&! /MusicBox|音乐盒/i.test(i.internal+i.name)&&!['BabyCannonballJellyfishItem','Cannonball'].includes(i.internal));
const itemsOut=[], unknownOut=[]; let copied=0;
for(const i of allGear){
 const kind=kindOf(i); if(!kind)continue; const st=stage.get(i.id); const finite=Number.isFinite(st);
 let sources=rawSources(i); let status,reason=null;
 if(finite){status=est.get(i.id)?'estimated':'derived';sources=sources.filter(s=>s.kind!=='drop'&&s.kind!=='container'&&s.kind!=='recipe'||validConds(s.conditions));}
 else {
  const specialDrops=sources.filter(s=>(s.kind==='drop'||s.kind==='container'||s.kind==='shop')&&s.conditions.some(isSpecialRaw));
  status=specialDrops.length?'special':'pending';
  if(status==='special'){ reason='仅在「残酷世界」限定条件下出现，常规流程不计入阶段。'; sources=specialDrops; } else { reason='当前版本的常规配方、掉落表与商店中未找到可判定的获取链，可能来自特殊交互或未公开机制。'; }
 }
 const iconSrc=path.join(HERE,'assets/items',i.id+'.png'); let icon=null;
 if(fs.existsSync(path.join(RAW,'icons',i.id+'.png'))){ fs.copyFileSync(path.join(RAW,'icons',i.id+'.png'),iconSrc); icon='assets/items/'+i.id+'.png'; copied++; }
 const tooltip=[...(Array.isArray(i.tooltip)?i.tooltip:[])].map(cleanTip).filter(Boolean);
 const stats=gearStats(i,kind);
 const out={id:i.id,name:i.name||i.internal,internal:i.internal,mod:i.mod,modLabel:MOD_LABEL[i.mod]||i.mod,kind,cls:classOf(i,kind),damage:kind==='weapon'?i.damage:null,defense:stats.defense,stats,tooltip,icon,stage:finite?st:null,status,reason,sources};
 if(finite)itemsOut.push(out);else unknownOut.push(out);
}
if(process.env.ATLAS_DEBUG) fs.writeFileSync(process.env.ATLAS_DEBUG,JSON.stringify(allGear.map(i=>({id:i.id,name:i.name,internal:i.internal,mod:i.mod,stage:Number.isFinite(stage.get(i.id))?stage.get(i.id):null,est:est.get(i.id),why:why.get(i.id),kind:kindOf(i)})),null,1));
if(process.env.ATLAS_DEBUG_ALL) fs.writeFileSync(process.env.ATLAS_DEBUG_ALL,JSON.stringify(items.map(i=>({id:i.id,name:i.name,internal:i.internal,mod:i.mod,stage:Number.isFinite(stage.get(i.id))?stage.get(i.id):null,est:est.get(i.id),why:why.get(i.id),kind:kindOf(i)})),null,1));
const result={meta:{title:'灾厄解锁表',generatedAt:new Date().toISOString(),versions:{CalamityMod:'2.2.4',CalamityEntropy:'4.3',CalamityOverhaul:'0.9209',CalValEX:'11.4.2',CatalystMod:'1.1.8',NoxusBoss:'1.2.31',tModLoader:'2026.10.3.1',Terraria:'1.4.4.9'},counts:{stages:stageOut.length,items:itemsOut.length,derived:itemsOut.filter(x=>x.status==='derived').length,estimated:itemsOut.filter(x=>x.status==='estimated').length,pending:unknownOut.filter(x=>x.status==='pending').length,special:unknownOut.filter(x=>x.status==='special').length,icons:copied},modLabels:MOD_LABEL},stages:stageOut,items:itemsOut,unknown:unknownOut};
fs.writeFileSync(path.join(HERE,'data.js'),'window.ATLAS_DATA = '+JSON.stringify(result)+';','utf8');
fs.writeFileSync(path.join(HERE,'data.json'),JSON.stringify(result),'utf8');
console.log('BUILT',JSON.stringify(result.meta.counts));
const per=stageOut.map(s=>s.id+' '+s.short+' '+itemsOut.filter(i=>i.stage===s.id).length); console.log(per.join(' | '));
console.log('UNKNOWN',unknownOut.map(i=>i.status+' '+i.id+' '+i.mod+' '+i.name+' '+i.internal).join('\n'));
