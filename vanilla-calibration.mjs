// Terraria vanilla progression calibration, applied after the generic gates.
// All overrides here are estimates from enemy / crafting / world tiers, not runtime fact.
export function calibrateVanilla({setItem,setNpc,shopGate,G}) {
  const EOW=G('Terraria EaterofWorlds'), BOC=G('Terraria BrainofCthulhu'), EYE=G('Terraria EyeofCthulhu');
  const SKEL=G('Terraria Skeletron'), WOFF=G('Terraria WallofFlesh');
  const TWINS=G('Terraria TheTwins'), DEST=G('Terraria TheDestroyer'), PRIME=G('Terraria SkeletronPrime');
  const PLANTERA=G('Terraria Plantera'), GOLEM=G('Terraria Golem'), MOON=G('Terraria MoonLord'), BLOOD=G('Terraria BloodMoon');
  const NOTE='原版进度估算';
  const set=(names,g,note=NOTE)=>{for(const n of names.trim().split(/\s+/))setItem(n,g,note);};
  // Hardmode metals and their mining / crafting gates.
  set('CobaltOre CobaltBar PalladiumOre PalladiumBar MythrilOre MythrilBar OrichalcumOre OrichalcumBar AdamantiteOre AdamantiteBar TitaniumOre TitaniumBar',WOFF);
  set('ChlorophyteOre ChlorophyteBar',Math.min(TWINS,DEST,PRIME));
  set('ShroomiteBar SpectreBar',PLANTERA);
  // Evil-biome tiers and early Hardmode materials.
  set('DemoniteOre DemoniteBar ShadowScale',EOW);
  set('CrimtaneOre CrimtaneBar TissueSample',BOC);
  set('Meteorite MeteoriteOre MeteoriteBar',EOW);
  set('SoulofFlight',WOFF);
  // Ankh Charm pieces come from Hardmode enemies / Hardmode Blood Moon.
  set('ArmorPolish IceSickle Blindfold Megaphone Nazar Vitamins Bezoar TrifoldMap AdhesiveBandage',WOFF);
  set('SanguineStaff SharpTears DripplerFlail TentacleSpike HamBat',WOFF);
  set('SharkToothNecklace',BLOOD);
  set('ClothierVoodooDoll TallyCounter BoneSword',SKEL);
  // Locks, dungeon chests and special drops.
  set('LockBox GoldenLockBox CobaltShield',SKEL);
  set('ObsidianLockbox ObsidianLockBox',SKEL);
  set('BeamSword',WOFF);
  set('BloodWater',BOC);
  // Old One's Army: T1 sentries appear with Tavernkeep, Ogre drops at T2, Betsy at T3.
  shopGate[550]=Math.min(EOW,BOC);
  set('ApprenticeScarf SquireShield HuntressBuckler MonkBelt DD2SquireDemonSword MonkStaffT1 MonkStaffT2 DD2PhoenixBow BookStaff',TWINS);
  set('DD2SquireBetsySword DD2BetsyBow MonkStaffT3 ApprenticeStaffT3 BetsyWings DD2BetsyWings',GOLEM);
  // Paladin is a Hardmode Dungeon enemy after Plantera.
  set('PaladinsShield PaladinsHammer',PLANTERA);
  // A few vanilla wiki / recipe entries not exposed by the runtime tables.
  set('PhilosophersStone TitanGlove MoonShell FrozenTurtleShell FlowerofFrost Keybrand Frostbrand IceBow FrostStaff PoisonStaff MagmaStone',WOFF);
  set('MagicDagger',WOFF);
  set('PowerGlove MechanicalGlove AnkhCharm AnkhShield',WOFF);
  set('VampireKnives ScourgeoftheCorruptor StaffoftheFrostHydra Venomstaff VenomStaff',WOFF);
  set('CrystalSerpent Toxikarp Bladetongue Swordfish ObsidianSwordfish PurpleClubberfish',WOFF);
  set('Blowpipe Gatligator',WOFF);
  set('PearlwoodSword PearlwoodBow',WOFF);
  set('Code1 Cascade Amarok HelFire',WOFF);
  set('MedusaHead',WOFF);
  set('TaxCollectorsStickOfDoom',WOFF);
  set('BerserkerGlove MoltenQuiver FireGauntlet',WOFF);
  set('CoolWhip MaceWhip',PLANTERA);
  set('StormTigerStaff',PLANTERA);
  set('Shroomerang',BOC);
  set('BatBat',PLANTERA);
  set('AbigailsFlower',WOFF);
  set('Trimarang',WOFF);
  // Angler rewards are random quest turn-ins and can arrive early.
  set('HighTestFishingLine AnglerEarring TackleBox FishFinder WeatherRadio Sextant Stopwatch LifeformAnalyzer DPSMeter FishermansGuide AnglerTackleBag',0);
  set('BrickLayer ExtendoGrip PaintSprayer PortableCementMixer ArchitectGizmoPack ActuationAccessory',WOFF);
  set('LavaproofTackleBag Android',WOFF);
  // Remaining vanilla equipment with well-known combat / exploration sources.
  set('Spear Javelin PaperAirplaneA PaperAirplaneB BalloonPufferfish',0);
  set('FinWings',0,'原版进度估算（渔夫任务奖励）');
  set('BloodyMachete BladedGlove',0,'原版进度估算（万圣节季节性掉落）');
  set('RedString CyanString PurpleString VioletString RainbowString BlackCounterweight YellowCounterweight',0,'原版进度估算（骷髅商人 / 早期探索）');
  set('AleThrowingGlove',EOW,'原版进度估算（季节性商店）');
  set('MoonCharm BoneWings BeeWings',WOFF);
  set('PiranhaGun RainbowGun FrostDaggerfish Code2 PocketMirror',WOFF);
  set('FrozenWings',G('Terraria FrostMoon'));
  set('Yelets',Math.min(TWINS,DEST,PRIME));
  set('Kraken',PLANTERA);
  set('SharkronBalloon BalloonHorseshoeSharkron',G('Terraria DukeFishron'));
  set('ZapinatorGray',EYE);
}
