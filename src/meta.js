// 强度、定位与装备数据
// 强度评级：seemeta 19.1 排位统计（S+ ~ D）；定位：op.gg 技能伤害类型 + tactics.tools 前排标记
// 出装：seemeta 各弈子页面胜率最高的三件套；娑娜按原帖“两件回蓝装”
window.S19META = {
  // 定位：T=坦克 F=前排战士 B=近战输出 AP=法系后排 AD=物理后排 AS=刺客 SP=辅助
  roles: {
    "Baron Nashor":"T","Rakan":"SP","Smeech":"B","Sona":"AP",
    "Akali TD":"AS","Akali KDA":"AS","Aphelios":"AD","Dr. Mundo":"T","Gwen":"AP","Janna":"SP","Lee Sin":"B",
    "Miss Fortune":"AD","Mordekaiser":"T","Nidalee":"AP","Nunu & Willump":"T","Pyke":"AS","Rell":"T","Taliyah":"AP",
    "Teemo":"AP","Twisted Fate":"AP","Vi":"B","Vladimir":"AP","Zeri":"AD",
    "Ahri":"AP","Alistar":"T","Alune":"SP","Aurora":"AP","Garen":"F","Graves":"AD","Jhin":"AD","Jinx":"AD","Kayle":"AP",
    "Leona":"T","Locke":"AS","Mel":"AP","Shyvana":"F","Thresh":"T","Vayne":"AD","Wukong":"F","Xayah":"AD","Yasuo":"AD",
    "Yone":"B","Yorick":"T","Yuumi":"SP","Zac":"T",
    "Amumu":"T","Bard":"SP","Braum":"T","Briar":"B","Draven":"AD","Ekko":"F","Evelynn":"AS","Galio":"T","K'Sante":"T",
    "Kai'Sa":"AD","Malzahar":"AP","Senna":"AD","Swain":"F","Syndra":"AP","Tibbers":"T","Viego":"AS",
    "Annie":"F","Ashe":"AD","Camille":"B","Ezreal":"AD","Gragas":"T","Illaoi":"T","Jax":"F","Karthus":"AP","Lucian":"AD",
    "Lulu":"SP","Lux":"AP","Nasus":"T","Qiyana":"AS","Renata Glasc":"AP","Renekton":"F","Samira":"AD","Seraphine":"AP","Tristana":"AD",
    "Elise":"F","Gnar":"B","Katarina":"AS","Kayn":"AS","Kennen":"T","Kobuko":"T","Lillia":"T","Neeko":"AP","Olaf":"T",
    "Sett":"F","Taric":"T","Varus":"AD","Yunara":"AD","Ziggs":"AP","Zoe":"AP"
  },
  // seemeta 强度评级（7 费未上榜，按 S 计，史密奇页面为 S+）
  tiers: {
    "Smeech":"S+","Sona":"S","Rakan":"S","Baron Nashor":"S",
    "Nidalee":"S+","Garen":"S","Rell":"S","Nunu & Willump":"S","Twisted Fate":"S","Akali KDA":"S","Teemo":"S","Taliyah":"S","Lee Sin":"S","Akali TD":"S",
    "Mel":"A","Dr. Mundo":"A","Ahri":"A","Zac":"A","Pyke":"A","Yuumi":"A","Vayne":"A","Vladimir":"A","Vi":"A","Jhin":"A","Thresh":"A",
    "Seraphine":"A","Lulu":"A","Zeri":"A","Miss Fortune":"A","Tristana":"A","Gwen":"A","Mordekaiser":"A","Aphelios":"A",
    "Galio":"B","Leona":"B","K'Sante":"B","Braum":"B","Yorick":"B","Olaf":"B","Shyvana":"B","Viego":"B","Nasus":"B","Jinx":"B","Yone":"B",
    "Alune":"B","Gnar":"B","Graves":"B","Locke":"B","Malzahar":"B","Ziggs":"B","Draven":"B","Kobuko":"B","Kayle":"B","Tibbers":"B","Amumu":"B","Janna":"B",
    "Swain":"C","Lucian":"C","Annie":"C","Bard":"C","Gragas":"C","Ekko":"C","Lillia":"C","Jax":"C","Neeko":"C","Taric":"C","Evelynn":"C","Aurora":"C",
    "Renekton":"C","Illaoi":"C","Camille":"C","Karthus":"C","Briar":"C","Lux":"C","Yasuo":"C","Syndra":"C","Varus":"C","Ashe":"C","Wukong":"C","Alistar":"C",
    "Kai'Sa":"D","Elise":"D","Kayn":"D","Sett":"D","Ezreal":"D","Samira":"D","Zoe":"D","Renata Glasc":"D","Xayah":"D","Kennen":"D","Qiyana":"D",
    "Senna":"D","Yunara":"D","Katarina":"D"
  },
  // 成装 = [散件, 散件]（端游通用合成表，金铲铲个别装备可能不同）
  items: {
    "无尽之刃":["大剑","拳套"],"死亡之刃":["大剑","大剑"],"巨人杀手":["大剑","反曲弓"],"夜之锋刃":["大剑","锁子甲"],
    "饮血剑":["大剑","负极斗篷"],"斯特拉克的挑战护手":["大剑","巨人腰带"],"朔极之矛":["大剑","女神泪"],"海克斯科技枪刃":["大剑","无用大棒"],
    "鬼索的狂暴之刃":["反曲弓","无用大棒"],"最后的轻语":["反曲弓","拳套"],"红霸符":["反曲弓","反曲弓"],"泰坦的坚决":["反曲弓","锁子甲"],
    "虚空之杖":["反曲弓","女神泪"],"纳什之牙":["反曲弓","巨人腰带"],
    "珠光护手":["无用大棒","拳套"],"灭世者的死亡之帽":["无用大棒","无用大棒"],"冕卫":["无用大棒","锁子甲"],"离子火花":["无用大棒","负极斗篷"],
    "莫雷洛秘典":["无用大棒","巨人腰带"],"大天使之杖":["无用大棒","女神泪"],
    "正义之手":["拳套","女神泪"],"坚定之心":["拳套","锁子甲"],"水银":["拳套","负极斗篷"],"打击者连枷":["拳套","巨人腰带"],"窃贼手套":["拳套","拳套"],
    "棘刺背心":["锁子甲","锁子甲"],"石像鬼石板甲":["锁子甲","负极斗篷"],"日炎斗篷":["锁子甲","巨人腰带"],"圣盾使的誓约":["锁子甲","女神泪"],
    "龙牙":["负极斗篷","负极斗篷"],"适应性头盔":["负极斗篷","女神泪"],"振奋盔甲":["负极斗篷","巨人腰带"],
    "狂徒铠甲":["巨人腰带","巨人腰带"],"救赎":["巨人腰带","女神泪"],"蓝霸符":["女神泪","女神泪"]
  },
  // 实战数据出装（seemeta 19.1 胜率最高的组合），未列出的按定位模板
  builds: {
    "Smeech":["夜之锋刃","饮血剑","斯特拉克的挑战护手"],
    "Sona":["蓝霸符","朔极之矛","珠光护手"],
    "Nidalee":["打击者连枷","珠光护手","朔极之矛"],
    "Mel":["虚空之杖","红霸符","朔极之矛"],
    "Vladimir":["蓝霸符","莫雷洛秘典","大天使之杖"],
    "Garen":["斯特拉克的挑战护手","斯特拉克的挑战护手","石像鬼石板甲"],
    "Rell":["狂徒铠甲","石像鬼石板甲","石像鬼石板甲"],
    "Zeri":["朔极之矛","朔极之矛","无尽之刃"],
    "Ahri":["珠光护手","灭世者的死亡之帽","朔极之矛"],
    "Alune":["珠光护手","莫雷洛秘典","朔极之矛"],
    "Jhin":["死亡之刃","无尽之刃","最后的轻语"],
    "Thresh":["冕卫","石像鬼石板甲","振奋盔甲"],
    "Ziggs":["鬼索的狂暴之刃","珠光护手","打击者连枷"],
    "Teemo":["珠光护手","朔极之矛","打击者连枷"]
  },
  templates: {
    T:["狂徒铠甲","石像鬼石板甲","龙牙"],
    F:["斯特拉克的挑战护手","石像鬼石板甲","振奋盔甲"],
    B:["饮血剑","斯特拉克的挑战护手","泰坦的坚决"],
    AP:["朔极之矛","珠光护手","灭世者的死亡之帽"],
    AD:["无尽之刃","鬼索的狂暴之刃","最后的轻语"],
    AS:["夜之锋刃","无尽之刃","饮血剑"],
    SP:["救赎","圣盾使的誓约","适应性头盔"]
  },
  roleName: { T:"坦克", F:"前排战士", B:"近战输出", AP:"法系输出", AD:"物理输出", AS:"刺客", SP:"辅助" }
};
