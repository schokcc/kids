// ============================================================================
// 童樂港灣 v4.0 — 全港親子實用百科資料庫
// 包含：14 條免費優先半日/全日路線、10 條親子單車徑／平衡車路線、
//      18 間免費公共圖書館「兒童故事時間」表、40 個港鐵站「BB車升降機／無障礙出口」備忘、
//      20 大星級育嬰室商場、5 款出街執袋清單、11 個官方預約及實用連結
// ============================================================================
window.HK_PLAY_EXTRAS = (function () {
  // ---------------- 1. 14 條免費優先半日／全日路線 ----------------
  const ITINERARIES = [
    {
      id: "route-hk-west",
      title: "港島西「恐龍遊戲室＋海濱日落」全免半日線",
      region: "香港島",
      budget: "$0（全免費）",
      duration: "約 3–4 小時",
      ages: "1–8歲",
      stroller: 3,
      weather: "晴天最正（落雨可留遊戲室＋圖書館）",
      summary: "堅尼地城平路極好推 BB 車，先玩冷氣恐龍遊戲室，傍晚吹海風踩平衡車睇維港日落！",
      steps: [
        { time: "14:00", venueId: "lcsd-smf", tip: "先到士美非路體育館玩 45 分鐘免費恐龍主題遊戲室（記得帶襪），樓下熟食中心可先醫肚。" },
        { time: "15:30", venueId: "park-belcherbay", tip: "步行 5 分鐘直達卑路乍灣海濱長廊，踩平衡車、玩創意遊樂區兼影日落靚相！" },
        { time: "17:15", venueId: "lcsd-stt", tip: "體力仲有剩？坐 1 個港鐵站到香港大學站石塘咀體育館再玩多一節天空主題遊戲室。" }
      ]
    },
    {
      id: "route-central-3museums",
      title: "中環「高空維港＋城市模型＋模擬揸船」冷氣知性線",
      region: "香港島",
      budget: "$0 – $30（極低消費）",
      duration: "約 4–5 小時",
      ages: "3–9歲",
      stroller: 3,
      weather: "落雨／酷熱首選（全程室內冷氣！）",
      summary: "中環平路天橋串連三大高質展館，最後花幾蚊坐天星小輪過海，初小及幼稚園生超滿足！",
      steps: [
        { time: "10:30", venueId: "mus-hkma", tip: "IFC 二期大堂出示身份證免費直上 55 樓金管局，睇無敵高空景＋玩貨幣互動機（星期六只開至 13:00）。" },
        { time: "12:00", venueId: "mus-citygallery", tip: "IFC 午餐後步行 6 分鐘到展城館，免費玩巨型香港城市模型與互動屏幕。" },
        { time: "14:30", venueId: "mus-maritime", tip: "行去 8 號碼頭香港海事博物館（小童 $15／3歲以下免費），必玩模擬揸貨櫃船駕駛室，玩完搭天星小輪！" }
      ]
    },
    {
      id: "route-hk-east",
      title: "港島東「真消防船＋海濱板道＋航海室」放電線",
      region: "香港島",
      budget: "$0（全免費）",
      duration: "約 4 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴天／微陰",
      summary: "太古至西灣河全海濱平路，免費登退役滅火輪睇駕駛室，再玩冷氣航海主題遊戲室！",
      steps: [
        { time: "10:30", venueId: "park-qb-fireboat", tip: "由太古城中心穿過直達鰂魚涌公園，免費登上「葛量洪號滅火輪」參觀（星期二休館）。" },
        { time: "12:30", venueId: "lcsd-ie", tip: "太古城午飯後漫步往西灣河港島東體育館（提前 30 分鐘攞籌），免費玩航海歷險室內遊戲室。" },
        { time: "15:00", venueId: "park-aldrichbay", tip: "順遊旁邊愛秩序灣公園漁村水景遊樂場，或到蘇豪東海旁飲杯咖啡休息。" }
      ]
    },
    {
      id: "route-ssp-king",
      title: "深水埗「水沙公園＋337㎡ 巨型碼頭室＋新圖書館」放電王道線",
      region: "九龍",
      budget: "$0（全免費）",
      duration: "約 4–5 小時",
      ages: "1–9歲",
      stroller: 3,
      weather: "晴雨皆宜（超近室內備案）",
      summary: "九龍西最強免費組合！旗艦共融公園配全九龍最新最大康文署遊戲室＋同棟新世代兒童圖書館。",
      steps: [
        { time: "10:00", venueId: "park-ssp-inclusive", tip: "趁早上唔太曬先衝深水埗公園共融遊樂場玩巨型沙池、6 米旋轉滑梯及嬉水噴霧（帶替換衫！）。" },
        { time: "12:30", venueId: "lcsd-ssp", tip: "於 V Walk 商場換衫午膳後，步行 5 分鐘到深水埗體育館（前 30 分鐘攞籌）玩 337㎡ 碼頭遊戲室！" },
        { time: "14:30", venueId: "mus-ssp-lib", tip: "落一層即到同棟深水埗公共圖書館睇兒童繪本或參加週末免費故事時間，完美收爐。" }
      ]
    },
    {
      id: "route-kaitak-new",
      title: "啟德「五行童樂園＋車站大草地＋免費 STEM 館」全新地標線",
      region: "九龍",
      budget: "$0（全免費）",
      duration: "約 4–5 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴天最正（落雨可轉 AIRSIDE／機電館）",
      summary: "全程全新無障礙商場與海濱園區，BB 車推得極度舒服，育嬰室全港最頂尖。",
      steps: [
        { time: "10:30", venueId: "park-kt-playfield5", tip: "先玩啟德體育園最新 4,300㎡「五行童樂園」，沙池、攀爬塔、飛索一次過玩齊！" },
        { time: "13:00", venueId: "mall-airside-garden", tip: "啟德零售館或 AIRSIDE 吃午餐兼在 6 樓空中花園草地透氣休息。" },
        { time: "15:00", venueId: "mus-emsd", tip: "星期六可順遊免費機電工程署「機電・夢飛翔」STEM 館，或於啟德車站廣場大草地繼續跑動。" }
      ]
    },
    {
      id: "route-tst-lowcost",
      title: "尖沙咀「紅鶴公園＋科學館／文物館＋孔雀滑梯」線",
      region: "九龍",
      budget: "$0 – $20（星期三全免！）",
      duration: "約 5 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴雨皆宜",
      summary: "市中心交通零難度！免費睇火烈鳥、玩全港最抵科學館兒童天地，黃昏再瀡 9 米孔雀滑梯。",
      steps: [
        { time: "10:30", venueId: "park-kowloonpark", tip: "尖沙咀站 A1 出口搭升降機入九龍公園睇大群粉紅紅鶴，熱了即入旁邊免費「香港文物探知館」吹冷氣。" },
        { time: "13:30", venueId: "mus-science", tip: "尖東午膳後直衝香港科學館 3 樓「兒童天地」玩小小工程師及運波波機（逢星期三全免，平日成人 $20！）。" },
        { time: "16:30", venueId: "mall-k11-peacock", tip: "傍晚到 K11 MUSEA 7 樓免費孔雀大滑梯睇維港黃昏景。" }
      ]
    },
    {
      id: "route-kt-waterfront",
      title: "觀塘「恐龍滑梯＋海濱音樂噴泉＋樹屋」九龍東全免線",
      region: "九龍",
      budget: "$0（全免費）",
      duration: "約 4 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴天／夏天玩水一流",
      summary: "遠離市中心逼人商場，九龍東海濱一條直路連玩嬉水噴泉與 8 米高樹屋！",
      steps: [
        { time: "11:00", venueId: "park-pingshek-dino", tip: "先到彩虹坪石遊樂場打卡兼玩巨型紅色恐龍骨滑梯（或改往九龍灣公園免費單車場）。" },
        { time: "14:00", venueId: "park-kwuntong-promenade", tip: "觀塘海濱花園玩音樂噴泉互動嬉水區（帶替換衫），吹海風極涼快。" },
        { time: "15:30", venueId: "park-chakuoling", tip: "沿全平海濱步道直推 BB 車至茶果嶺海濱公園，挑戰 8 米高繩網樹屋與 5 組滑梯！" }
      ]
    },
    {
      id: "route-shatin-triple",
      title: "沙田「兒童探知館＋320㎡遊戲室＋恐龍＋史諾比」零消費全日線",
      region: "新界東",
      budget: "$0（全免費）",
      duration: "全日 5–6 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴雨皆宜（室內外完美銜接）",
      summary: "全港免費親子密度最高的一條線！四個高質免費場地全在沙田／車公廟站步行圈內。",
      steps: [
        { time: "10:15", venueId: "mus-heritage", tip: "車公廟站落車入香港文化博物館免費「兒童探知館」玩懷舊童玩屋及掘沙體驗。" },
        { time: "12:00", venueId: "lcsd-ckt", tip: "行 5 分鐘到車公廟體育館排隊玩 320㎡「奇妙方塊」遊戲室（每節 25 分鐘流轉快）。" },
        { time: "14:30", venueId: "mall-ntp-dinopark", tip: "新城市廣場醫肚後上 5 樓「Dino Park 恐龍公園」玩巨型暴龍滑梯＋飛索，順便落 3 樓坐免費史諾比小船！" }
      ]
    },
    {
      id: "route-mos-saisha",
      title: "馬鞍山×西沙「礦場遊戲室＋GO PARK 遊樂場＋安全單車徑」線",
      region: "新界東",
      budget: "$0（全免費）",
      duration: "約 4–5 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴天最正（陰天亦極舒服）",
      summary: "新界東最新最紅放電組合！早上免費玩馬鞍山礦場遊戲室＋海景公園，下午轉入西沙 GO PARK 任跑踩車！",
      steps: [
        { time: "10:30", venueId: "lcsd-mos", tip: "馬鞍山站步行直達馬鞍山體育館，玩 210㎡「礦場」主題免費室內遊戲室（門外有大草地公園）。" },
        { time: "12:30", venueId: "park-maonshanpark", tip: "在馬鞍山海濱公園迷宮與大草地散步醫肚，吹海風眺望八仙嶺。" },
        { time: "14:30", venueId: "park-saisha-gopark", tip: "於馬鞍山市中心／大學站搭 581／582 巴士直達西沙 GO PARK，免費玩 4 萬呎三大兒童遊樂場＋1.5km 無車安全單車徑！" }
      ]
    },
    {
      id: "route-taipo-train",
      title: "大埔「真火車＋新淨海洋室＋海濱放風箏」放電線",
      region: "新界東",
      budget: "$0（全免費）",
      duration: "約 4–5 小時",
      ages: "1–9歲",
      stroller: 3,
      weather: "晴天／微風",
      summary: "大埔墟街市熟食中心平靚正醫肚，連玩真火車、全新海洋遊戲室及 22 公頃海濱公園！",
      steps: [
        { time: "10:30", venueId: "mus-railway", tip: "香港鐵路博物館免費上 6 輛真實古董火車車廂（星期二休館）。" },
        { time: "12:30", venueId: "lcsd-tcs", tip: "大埔墟街市熟食中心平價午膳後，步行至東昌街體育館玩超新淨 200㎡ 海洋世界遊戲室。" },
        { time: "15:00", venueId: "park-taipowaterfront", tip: "轉巴士 K17／71K 或踩單車往大埔海濱公園睇免費昆蟲屋、登回歸塔及放風箏！" }
      ]
    },
    {
      id: "route-tko-sea",
      title: "將軍澳「海洋遊戲室＋採光圖書館＋單車館草坪＋跨灣海濱」線",
      region: "新界東",
      budget: "$0（全免費）",
      duration: "約 4–5 小時",
      ages: "1–9歲",
      stroller: 3,
      weather: "晴天／傍晚最舒服",
      summary: "全港最適合 BB 車與兒童平衡車的新市鎮路線，全程平坦零梯級！",
      steps: [
        { time: "10:30", venueId: "lcsd-tkl", tip: "調景嶺站 A2 出口步行 3 分鐘玩 267㎡ 海洋遊戲室，等攞籌時即入同棟「調景嶺圖書館」睇繪本！" },
        { time: "13:30", venueId: "park-velodrome", tip: "PopCorn 午飯後到香港單車館公園超大草坪野餐＋共融遊樂場大放電。" },
        { time: "16:00", venueId: "park-tko-south-promenade", tip: "傍晚推 BB 車／踩平衡車逛將軍澳南海濱長廊及跨灣大橋，睇海景食晚飯！" }
      ]
    },
    {
      id: "route-tw-lazy",
      title: "荃灣「港鐵 5 分鐘圈」零行路懶人 BB 車放電線",
      region: "新界西",
      budget: "$0（全免費）",
      duration: "約 4 小時",
      ages: "1–9歲",
      stroller: 3,
      weather: "晴雨皆宜",
      summary: "全部場地圍繞荃灣西站／荃灣站步行 3–5 分鐘內，帶兩個細路推雙人車都唔怕攰！",
      steps: [
        { time: "10:30", venueId: "mall-tsuenwanplaza", tip: "荃灣西站 A2 出口直上荃灣廣場 L5 玩 3 萬呎免費彩虹晴空塔與 7 條長滑梯！" },
        { time: "13:00", venueId: "lcsd-tw", tip: "如心廣場或海之戀食飯後，步行 5 分鐘到荃灣體育館（前 30 分鐘攞籌）玩 220㎡ 海洋遊戲室。" },
        { time: "15:00", venueId: "park-tsuenwan", tip: "出門即荃灣公園及海濱長廊吹海風；如遇落雨可轉往荃灣站「D·PARK 愉景新城」或「三棟屋非遺中心」。" }
      ]
    },
    {
      id: "route-tm-yl",
      title: "新界西「水沙公園＋345㎡ 太空室＋單車交通安全城」全免全日線",
      region: "新界西",
      budget: "$0（全免費）",
      duration: "全日 5 小時",
      ages: "2–9歲",
      stroller: 3,
      weather: "晴天最正（星期一上午避開屯門公園保養）",
      summary: "屯門區免費放電天花板！玩水玩沙、太空遊戲室、交通安全城輕鐵一站串連！",
      steps: [
        { time: "10:00", venueId: "park-tuenmun-inclusive", tip: "港鐵屯門站直達屯門公園共融遊樂場玩水沙 7 大區＋免費參觀爬蟲館（旁邊即屯門圖書館可唞涼）。" },
        { time: "13:00", venueId: "lcsd-sltm", tip: "V City 午飯換片後坐 2 個輕鐵站到兆麟體育館（前 30 分鐘攞籌）玩 345.5㎡ 超人氣太空火箭遊戲室！" },
        { time: "15:30", venueId: "park-rst-tuenmun", tip: "體力充沛可搭輕鐵到湖山遊樂場交通安全城，現場平價租兒童單車安全兜風！" }
      ]
    },
    {
      id: "route-lantau-lake",
      title: "大嶼山「迪欣湖野餐踩車＋東涌海濱＋睇飛機升降」慢活線",
      region: "新界西及離島",
      budget: "$0（全免費，租腳踏車另計）",
      duration: "全日 5–6 小時",
      ages: "1–9歲",
      stroller: 3,
      weather: "晴天／涼爽秋冬最一流",
      summary: "空間感全港最強！早上迪欣湖環湖野餐放電，下午去東涌海濱吹風或上民航處免費睇真飛機！",
      steps: [
        { time: "10:30", venueId: "park-inspiration-lake", tip: "港鐵迪士尼站轉巴士 R8 直達迪欣湖，免費大草坪野餐、玩兒童遊樂場兼推 BB 車／踩腳踏車環湖 1.5km。" },
        { time: "14:00", venueId: "park-tungchung-promenade", tip: "東薈城午膳換片後逛東涌東海濱長廊，睇昂坪纜車越過海灣及飛機低空掠過。" },
        { time: "15:45", venueId: "lcsd-tcm", tip: "遇雨或想歎冷氣可步行至東涌文東路體育館免費室內遊戲室（或平日提前到機場民航處航空教育徑）。" }
      ]
    }
  ];

  // ---------------- 2. 全港 10 條親子單車徑／平衡車實戰路線 ----------------
  const CYCLING_ROUTES = [
    {
      id: "bike-shatin-taipo",
      title: "沙田城門河 → 科學園 → 大埔海濱公園（新界東王道平路）",
      region: "新界東",
      level: "初學輔助轆平路",
      levelCls: "badge-free",
      distance: "單程約 10 km（科學園折返約 5 km）",
      duration: "1 – 2.5 小時",
      ages: "3–10歲",
      mtr: "起點：大圍站 A / 沙田站 / 沙田公園｜終點：大埔墟站",
      rental: "大圍站、沙田公園及大埔海濱均有多間租車店，齊備 14–20 吋兒童車、輔助轆、親子車及嬰兒座椅（多數支援大圍租、大埔還，約 $60–$100/日）。",
      supply: "沿途經沙田公園、白石角海濱長廊、科學園（海量餐廳、潔淨洗手間及育嬰室）及大埔海濱公園。",
      tip: "⚠️ 如帶 3–5 歲幼兒，強烈建議直接由「科學園／白石角」起步踩往大埔海濱（約 5km 全海景平路），人流較少兼省卻城門河市區擠塞；另留意城門河東岸近車公廟段間中有臨時改道。",
      venueIds: ["park-sciencepark", "park-taipowaterfront"]
    },
    {
      id: "bike-taipo-taimeituk",
      title: "大埔海濱公園 → 汀角路 → 大美督主壩（初小海風日落徑）",
      region: "新界東",
      level: "初小長途海景徑",
      levelCls: "badge-primary",
      distance: "單程約 8.5 km",
      duration: "約 1.5 小時",
      ages: "6–10歲",
      mtr: "大埔墟站轉巴士 K17／75K（大美督回程可搭 75K 直返大埔墟站）",
      rental: "大埔海濱公園及大美督均有大量租車店（支援大埔租、大美督還），提供兒童單車及四人家庭車。",
      supply: "沿途經三門仔路口及大美督燒烤場、士多食肆、放風箏大壩及洗手間。",
      tip: "大美督主壩極開揚睇船灣淡水湖日落超靚！但汀角路段有少量輕微暗斜及過馬路位，建議已拆輔助轆的 6 歲以上初小生先挑戰。",
      venueIds: ["park-taipowaterfront"]
    },
    {
      id: "bike-saisha-gopark",
      title: "西沙 GO PARK 1.5km 雙線安全單車徑（無車內外環！）",
      region: "新界東",
      level: "幼兒平衡車零斜路",
      levelCls: "badge-free",
      distance: "1.5 km 環迴（可無限兜圈）",
      duration: "1 – 2 小時",
      ages: "2–9歲",
      mtr: "大學站 / 烏溪沙站轉巴士 581／582 直達西沙 GO PARK",
      rental: "場內設單車租賃服務，亦可自帶平衡車／兒童單車免費入徑練習。",
      supply: "場內食肆、超級乾淨商場級育嬰室及 4 萬呎三大免費兒童遊樂場一應俱全。",
      tip: "全港最新設計！平坦內環專給幼兒踩平衡車及學踩車，外環給哥哥姐姐加速，完全遠離真實汽車馬路，家長坐旁睇住極安心。",
      venueIds: ["park-saisha-gopark"]
    },
    {
      id: "bike-tko-crossbay",
      title: "將軍澳南海濱長廊 → 跨灣連接路單車徑（最靚海上單車橋）",
      region: "新界東",
      level: "初學輔助轆平路",
      levelCls: "badge-free",
      distance: "來回約 5 – 8 km",
      duration: "1 – 1.5 小時",
      ages: "3–10歲",
      mtr: "將軍澳站 A2 / 調景嶺站 A2 / 康城站（全平路升降機直達）",
      rental: "將軍澳單車館公園旁及海濱一帶有多間單車店，提供兒童車、輔助轆及平衡車租借。",
      supply: "海濱南沿線海量海景親子餐廳、Donki、PopCorn 育嬰室及免費飲水機。",
      tip: "跨灣大橋「雙拱鋼橋」設有獨立寬闊單車徑與行人路（人車分隔），唯橋面風勢較大且有溫和上斜，幼兒建議在海濱平路段踩，初小生可踩過橋直達康城！",
      venueIds: ["park-tko-south-promenade", "park-velodrome"]
    },
    {
      id: "bike-klb-pkv",
      title: "九龍東雙免費單車場：九龍灣公園 ＋ 蒲崗村道公園",
      region: "九龍",
      level: "幼兒平衡車零斜路",
      levelCls: "badge-free",
      distance: "獨立安全練習場（2,800㎡ / 1km 高架徑）",
      duration: "1 – 2 小時",
      ages: "2–10歲",
      mtr: "九龍灣站 B 出口（九龍灣公園）／鑽石山站轉 33M 小巴（蒲崗村道）",
      rental: "九龍灣公園需自備平衡車／兒童單車；蒲崗村道公園場內設官方租車亭（有童車及頭盔租）。",
      supply: "公園內設飲水機、洗手間及兒童遊樂場；蒲崗村道設育嬰室及停車場。",
      tip: "市區學踩兩輪單車首選！九龍灣公園兒童單車場有小彎及極溫和斜坡，週末都不算逼；蒲崗村道高架徑須滿 8 歲／熟手先可上，幼童可在下層專屬練習區玩。",
      venueIds: ["park-klb-cycling", "park-pkv-cycling"]
    },
    {
      id: "bike-wkcd",
      title: "西九文化區藝術公園海濱長廊（市區海景平路＋草地野餐）",
      region: "九龍",
      level: "幼兒平衡車零斜路",
      levelCls: "badge-free",
      distance: "約 2 – 3 km 全平海濱",
      duration: "1 – 2 小時",
      ages: "2–8歲",
      mtr: "九龍站 C1/D1 經圓方步行約 10 分鐘／柯士甸站",
      rental: "園內「悠遊西九」設有智能單車租借站，有兒童車、輔助轆及家庭單車（按小時收費），亦可免費自帶平衡車。",
      supply: "海濱多間 Cafe、輕食亭、寬敞洗手間，換片可返回圓方 ELEMENTS 星級育嬰室。",
      tip: "無斜路無馬路、面向維港中環天際線！黃昏 16:30–18:00 踩平衡車兼草地睇日落，係九龍區最寫意親子活動。",
      venueIds: ["park-wkcd"]
    },
    {
      id: "bike-hk-island",
      title: "港島海濱平衡車雙寶：卑路乍灣海濱 ＋ 炮台山東岸板道",
      region: "香港島",
      level: "幼兒平衡車零斜路",
      levelCls: "badge-free",
      distance: "約 1 – 2.2 km 海濱共享空間",
      duration: "1 – 1.5 小時",
      ages: "2–7歲",
      mtr: "堅尼地城站 C 出口（卑路乍灣）／炮台山站 A 出口（東岸公園）",
      rental: "屬免費海濱公共空間，需自備平衡車或滑板車（港島少有寬闊平路安全位）。",
      supply: "卑路乍灣旁即堅尼地城海量食肆及士美非路熟食中心；東岸板道設有遮蔭涼亭及洗手間。",
      tip: "港島山多路窄難踩車，呢兩個海濱共享空間全平無車流，帶住摺疊平衡車／BB車坐港鐵一程直達，放學或週末放電超方便！",
      venueIds: ["park-belcherbay", "park-eastcoast-boardwalk"]
    },
    {
      id: "bike-tsuenwan-sea",
      title: "荃灣海濱公園 → 麗城 → 深井方向單車徑（新界西海景平路）",
      region: "新界西及離島",
      level: "初學輔助轆平路",
      levelCls: "badge-free",
      distance: "來回約 4 – 6 km",
      duration: "1 – 1.5 小時",
      ages: "3–9歲",
      mtr: "荃灣西站 B1/D 出口直達海濱單車徑起點",
      rental: "海濱公園沿線缺乏大型租車店，建議自備平衡車／摺車／兒童單車，或於附近屋苑車行查詢。",
      supply: "起點旁邊即海之戀商場、荃灣廣場及如心廣場（星級育嬰室及餐廳齊全）。",
      tip: "沿青衣海峽飽覽汀九橋靚景！海濱公園至麗城段（單程約 2.2km）全段平坦筆直，非常適合 3–7 歲小朋友練習長距離踩車。",
      venueIds: ["park-tsuenwan", "park-tsuenwan-riviera"]
    },
    {
      id: "bike-tm-yl-namsangwai",
      title: "屯門湖山交通安全城 ／ 元朗南生圍自然濕地輕鬆踩",
      region: "新界西及離島",
      level: "初學輔助轆平路",
      levelCls: "badge-free",
      distance: "交通安全城任踩 ／ 南生圍環圈約 5 km",
      duration: "1.5 – 2 小時",
      ages: "3–10歲",
      mtr: "輕鐵屯門碼頭／兆禧站（湖山）；元朗站 G2 出口（南生圍）",
      rental: "湖山交通安全城旁有超平租童車店；元朗站附近單車店可租親子車往南生圍（搭 $7 橫水渡連單車超得意！）。",
      supply: "湖山近海翠坊商場；南生圍有士多豆花茶果（但洗手間較簡陋，出發前先在 YOHO MALL 換片）。",
      tip: "學睇紅綠燈、斑馬線必去「湖山交通安全城」（另北角、秀茂坪、沙田均設免費交通安全城）；想親親大自然睇候鳥就踩元朗南生圍！",
      venueIds: ["park-rst-tuenmun", "park-namsangwai"]
    },
    {
      id: "bike-lantau-lake",
      title: "迪欣湖 1.5km 環湖家庭腳踏車 ＋ 東涌東海濱單車徑",
      region: "新界西及離島",
      level: "幼兒平衡車零斜路",
      levelCls: "badge-free",
      distance: "迪欣湖 1.5 km ／ 東涌海濱約 3 km",
      duration: "1 – 2 小時",
      ages: "1–9歲",
      mtr: "迪士尼站轉 R8（迪欣湖）／東涌站 C 出口（東涌海濱）",
      rental: "迪欣湖租車亭提供雙人／四人有篷家庭腳踏車（幼童可坐前排安全帶位，約 $120–$140/小時）；東涌逸東／海濱亦有租車店。",
      supply: "迪欣湖門外有 7-Eleven、飲水機及育嬰換片間；東涌直連東薈城名店倉。",
      tip: "一家大細連 BB 都可以一齊坐家庭車環湖！留意搭港鐵攜帶單車須符合「長闊高總和 ≤ 170cm」或摺好入袋，幼兒平衡車一般裝入布袋即可輕鬆過閘。",
      venueIds: ["park-inspiration-lake", "park-tungchung-promenade"]
    }
  ];

  // ---------------- 3. 全港 18 間免費公共圖書館「兒童故事時間」時間表 ----------------
  const LIBRARY_STORYTIMES = [
    {
      name: "香港中央圖書館（2樓兒童圖書館）",
      region: "香港島", district: "灣仔區",
      mtr: "銅鑼灣站 F 出口（推車建議避開無 Lift 嘅天后站）",
      schedule: "逢星期六及星期日（常設 14:30 / 15:30 粵語及英語場次，按月更新主題）",
      lang: "粵語 / 英語", ages: "4–8歲",
      note: "同層有免費「玩具圖書館」（需提前登記／即場候位），落雨天港島最強免費室內聖地！",
      venueId: "mus-hkcl-toy"
    },
    {
      name: "大會堂公共圖書館（兒童圖書館）",
      region: "香港島", district: "中西區",
      mtr: "中環站 K / 香港站 A2 出口經天橋步行 6 分鐘",
      schedule: "逢星期六 14:30 – 15:30（粵語／英語輪流舉行）",
      lang: "粵語 / 英語", ages: "4–8歲",
      note: "隔壁即係免費「展城館」，聽完故事行過去玩香港城市模型剛剛好！",
      venueId: "mus-citygallery"
    },
    {
      name: "北角／鰂魚涌公共圖書館",
      region: "香港島", district: "東區",
      mtr: "北角站 A1（北角）／鰂魚涌站 A 出口（鰂魚涌市政大廈）",
      schedule: "指定星期六或星期日 14:30 – 15:30 / 15:00 – 16:00",
      lang: "粵語", ages: "4–8歲",
      note: "鰂魚涌圖書館同棟市政大廈有熟食中心及近港島東體育館，港島東家庭落雨必去。",
      venueId: "lcsd-ie"
    },
    {
      name: "鴨脷洲公共圖書館",
      region: "香港島", district: "南區",
      mtr: "利東站 A1 出口（鴨脷洲市政大廈 5 樓）",
      schedule: "指定星期六 15:00 – 16:00",
      lang: "粵語", ages: "4–8歲",
      note: "同棟市政大廈內即有「鴨脷洲體育館免費兒童遊戲室」，落雨一棟樓玩足半日！",
      venueId: "lcsd-alc"
    },
    {
      name: "深水埗公共圖書館（推廣活動室）",
      region: "九龍", district: "深水埗區",
      mtr: "南昌站 A2 / 長沙灣站 A1 出口步行 6 分鐘",
      schedule: "逢星期日 14:00 – 15:00（常設粵語故事＋親子小手工）",
      lang: "粵語", ages: "4–8歲",
      note: "全新旗艦館！同棟樓上即係全九龍最大「深水埗體育館 337㎡ 免費遊戲室」，聽完故事直接上去放電！",
      venueId: "mus-ssp-lib"
    },
    {
      name: "九龍公共圖書館（推廣活動室）",
      region: "九龍", district: "九龍城區",
      mtr: "旺角東站 B 出口或巴士直達培正道門口",
      schedule: "逢星期六 10:30 – 11:30（粵語／間中設普通話或英語場）",
      lang: "粵語 / 普通話", ages: "4–8歲",
      note: "九龍區最大兒童繪本庫，活動室寬敞，常附繪畫或小手工環節。",
      venueId: "mus-kln-lib"
    },
    {
      name: "尖沙咀公共圖書館",
      region: "九龍", district: "油尖旺區",
      mtr: "尖沙咀站 A1 / 尖東站 P2（華懋廣場內）",
      schedule: "指定星期六 15:30 – 16:30（故事＋填色／貼紙手工）",
      lang: "粵語", ages: "4–8歲",
      note: "就在科學館對面步行 3 分鐘！行完科學館可順路聽免費故事吹冷氣。",
      venueId: "mus-science"
    },
    {
      name: "大角咀公共圖書館",
      region: "九龍", district: "油尖旺區",
      mtr: "奧運站 C1 出口步行 6 分鐘（大角咀市政大廈 3 樓）",
      schedule: "指定星期日 14:00 – 15:00",
      lang: "粵語", ages: "4–8歲",
      note: "同棟市政大廈樓上即係超人氣 292㎡「大角咀體育館海洋遊戲室」，完美一條龍！",
      venueId: "lcsd-tkt"
    },
    {
      name: "藍田公共圖書館（推廣活動室）",
      region: "九龍", district: "觀塘區",
      mtr: "藍田站 A 出口（藍田綜合大樓 5–6 樓）",
      schedule: "逢星期六 14:30 – 15:30 / 15:00 – 16:00",
      lang: "粵語", ages: "4–8歲",
      note: "綜合大樓環境新淨光猛，近藍田南體育館及匯景商場，九龍東親子週末好去處。",
      venueId: "lcsd-lts"
    },
    {
      name: "龍興／富山／牛池灣公共圖書館",
      region: "九龍", district: "黃大仙區",
      mtr: "黃大仙站（龍興）／彩虹站 C 出口（牛池灣市政大廈）",
      schedule: "指定星期六（富山 15:00–16:00）／星期日（龍興 15:00–16:00）",
      lang: "粵語", ages: "4–8歲",
      note: "經常包含故事＋自備顏色筆小手工，免費培養閱讀習慣。",
      venueId: "lcsd-pkv"
    },
    {
      name: "沙田公共圖書館（推廣活動室）",
      region: "新界東", district: "沙田區",
      mtr: "沙田站 A 出口經新城市廣場步行 5 分鐘（近沙田公園）",
      schedule: "逢星期六 10:30 – 11:30（或 10:00 – 11:00）",
      lang: "粵語 / 英語", ages: "4–8歲",
      note: "聽完早上故事剛好去新城市廣場食飯，下午玩免費 Dino Park 恐龍公園或沙田公園！",
      venueId: "park-shatinpark"
    },
    {
      name: "馬鞍山公共圖書館",
      region: "新界東", district: "沙田區",
      mtr: "馬鞍山站 A1 出口步行 5 分鐘（鄰近馬鞍山公園）",
      schedule: "指定星期六 14:30 – 15:30（常設互動故事＋戲劇遊戲）",
      lang: "粵語", ages: "4–8歲",
      note: "隔離就係馬鞍山體育館免費礦場遊戲室＋海濱大草地公園！",
      venueId: "lcsd-mos"
    },
    {
      name: "調景嶺公共圖書館（兒童圖書館）",
      region: "新界東", district: "西貢區",
      mtr: "調景嶺站 A2 出口步行 3 分鐘",
      schedule: "逢星期六 14:00 – 15:00（粵語故事＋互動討論）",
      lang: "粵語", ages: "4–8歲",
      note: "全將軍澳最靚落地玻璃兒童館！旁邊同建築群即係調景嶺體育館 267㎡ 遊戲室！",
      venueId: "mus-tkl-lib"
    },
    {
      name: "將軍澳公共圖書館（推廣活動室）",
      region: "新界東", district: "西貢區",
      mtr: "寶琳站 C 出口步行 5 分鐘",
      schedule: "逢星期日 11:00 – 12:00（部分場次 12:30 – 13:30）",
      lang: "粵語", ages: "4–8歲",
      note: "隔壁即係「寶康公園共融遊樂場」及寶琳站商場，星期日早上聽完故事去放電啱晒！",
      venueId: "park-pohong"
    },
    {
      name: "大埔公共圖書館",
      region: "新界東", district: "大埔區",
      mtr: "大埔墟站 A2 出口步行 8 分鐘（大埔綜合大樓 5 樓）",
      schedule: "指定星期六 14:30 – 15:30",
      lang: "粵語", ages: "4–8歲",
      note: "樓下就係大埔墟熟食中心醫肚，同區可順遊香港鐵路博物館及東昌街遊戲室。",
      venueId: "lcsd-tcs"
    },
    {
      name: "荃灣公共圖書館（推廣活動室）",
      region: "新界西及離島", district: "荃灣區",
      mtr: "荃灣站 A / 荃灣西站步行 8 分鐘（近荃灣大會堂）",
      schedule: "逢星期六 14:00 – 15:00（常設粵語故事時間）",
      lang: "粵語", ages: "4–8歲",
      note: "行 5 分鐘即到荃灣廣場免費 PLAY GARDEN 或荃灣公園，食飯換片極方便。",
      venueId: "mall-tsuenwanplaza"
    },
    {
      name: "屯門公共圖書館（推廣活動室）",
      region: "新界西及離島", district: "屯門區",
      mtr: "屯門站 B 出口步行 5 分鐘（屯門公園旁）",
      schedule: "指定星期六或星期日 11:00 – 12:00 / 14:30 – 15:30",
      lang: "粵語", ages: "4–8歲",
      note: "地下全平路直入推 BB 車無難度，出門口即到屯門公園共融遊樂場！",
      venueId: "mus-tm-lib"
    },
    {
      name: "屏山天水圍公共圖書館（兒童圖書館）",
      region: "新界西及離島", district: "元朗區",
      mtr: "天水圍站 E3 出口步行 2 分鐘",
      schedule: "逢星期六 11:00 – 12:00（粵語／間中設普通話場）",
      lang: "粵語 / 普通話", ages: "4–8歲",
      note: "全港最靚庭園式設計圖書館！同棟樓上有屏山天水圍體育館免費遊戲室，落雨天完美組合。",
      venueId: "mus-pingshan-lib"
    }
  ];

  // ---------------- 4. 港鐵站「BB車升降機／無障礙出口」實戰備忘錄（40 大親子常用站） ----------------
  const MTR_LIFT_GUIDE = [
    // 港島綫
    { station: "堅尼地城站", line: "港島綫", lifts: "A 及 B 出口（設升降機＋斜道）", trap: "C 出口往卑路乍灣雖較近但為扶手電梯，推 BB 車建議改行 A/B 出口搭 Lift 上地面再平路步行 5 分鐘。", carTip: "大堂↔月台設升降機", toilet: "大堂非付費區", phone: "2307 5366" },
    { station: "香港大學站", line: "港島綫", lifts: "A1、A2、B1、C1、C2 均設特大高速升降機", trap: "全站屬深層高速升降機設計，推 BB 車極方便！去石塘咀體育館行 B1 出口最順。", carTip: "跟月台「升降機」標誌", toilet: "大堂已付費區", phone: "2517 0933" },
    { station: "中環站", line: "港島綫", lifts: "J、K 出口方向或行連接通道往「香港站 A / E 出口」搭升降機", trap: "⚠️ 舊站著名陷阱！通往 E/F/G/H 出口通道有梯級，去展城館／海事博物館／IFC 推 BB 車強烈建議經站內平路行去「香港站」出閘搭 Lift！", carTip: "月台升降機近中段", toilet: "香港站大堂已付費區", phone: "2881 8888" },
    { station: "香港站", line: "東涌綫", lifts: "A2、E 及 F 出口（直連 IFC 商場升降機）", trap: "比中環站好推十倍！IFC 商場內育嬰室極乾淨，去展城館及中環碼頭均全平天橋直達。", carTip: "東涌綫月台近車尾有大 Lift", toilet: "大堂已付費區", phone: "2881 8888" },
    { station: "金鐘站", line: "港島綫", lifts: "E 出口（港鐵升降機）及經太古廣場 F 出口商場升降機", trap: "⚠️ A 及 D 出口僅設輪椅升降台（需職員操作，BB 車較不便）；去香港公園推 BB 車行「F 出口入太古廣場」搭商場大 Lift 最舒服！", carTip: "四線轉乘站，升降機排隊較長宜預多 3 分鐘", toilet: "大堂層", phone: "2922 1400" },
    { station: "會展站", line: "東鐵綫", lifts: "A1、A2、A3、B1、B2（全新站全線設升降機／斜道）", trap: "去灣仔海濱「水上運動及康樂主題區」推車比灣仔站順好多！A2 出口上地面行 4 分鐘即到海濱。", carTip: "新站大堂↔月台設多部寬敞升降機", toilet: "大堂已付費區", phone: "2687 6211" },
    { station: "灣仔站", line: "港島綫", lifts: "A3、A4 出口天橋升降機（非港鐵管理）及近客務中心往地面升降機", trap: "⚠️ 舊站多個地面出口僅設樓梯或窄扶手電梯，推 BB 車去灣仔海濱建議改搭東鐵綫到「會展站」。", carTip: "月台只有一部 Lift，繁忙時間需等候", toilet: "大堂層", phone: "2881 8888" },
    { station: "銅鑼灣站", line: "港島綫", lifts: "F1 出口（渣甸坊方向升降機）及經時代廣場 A 出口／希慎 F2 商場升降機", trap: "⚠️ 站內分東、西大堂且極多窄扶手電梯；去維園／中央圖書館切忌行 E 出口樓梯，改用 F1 地面升降機或希慎廣場升降機上地面最穩陣。", carTip: "上落兩層月台分開，留意往柴灣／堅尼地城 Lift 方向", toilet: "站內無公眾廁所，可用希慎／利園二期", phone: "2881 8888" },
    { station: "天后站", line: "港島綫", lifts: "⚠️ 閘外往地面【無升降機】！僅設扶手電梯及樓梯", trap: "🚨 港島頭號 BB 車地雷站！去維園或中央圖書館推 BB 車，千萬唔好喺天后站落！改搭電車／巴士或銅鑼灣站出閘再平路推過去！", carTip: "大堂↔月台有 Lift，但出唔到地面", toilet: "站內無廁所，需往維園／中央圖書館", phone: "2881 8888" },
    { station: "太古站", line: "港島綫", lifts: "D1、D2 及 E 出口經太古城中心商場升降機直達", trap: "推 BB 車去鰂魚涌公園滅火輪或港島東體育館，直接入太古城中心（D2/E）歎冷氣搭大 Lift 出海濱最輕鬆！", carTip: "月台中央設大升降機", toilet: "太古城中心各層設星級育嬰室", phone: "2881 8888" },
    { station: "西灣河站", line: "港島綫", lifts: "A 出口（太安樓方向）設站外升降機", trap: "B 出口多為樓梯／扶手電梯，推 BB 車往港島東體育館及愛秩序灣公園記得用 A 出口升降機。", carTip: "大堂↔月台設升降機", toilet: "可往港島東體育館／愛秩序灣街市", phone: "2881 8888" },
    { station: "海洋公園站", line: "南港島綫", lifts: "A、B、C 出口全線設大升降機及平路天橋", trap: "全線南港島綫均為新站，無障礙設計滿分，推雙人 BB 車都零壓力。", carTip: "月台中央升降機直落大堂", toilet: "大堂已付費區", phone: "2881 8888" },

    // 荃灣綫 & 觀塘綫
    { station: "尖沙咀站", line: "荃灣綫", lifts: "A1 出口（九龍公園／清真寺旁地面升降機）及 H/R 出口經 iSQUARE 商場升降機", trap: "⚠️ B1/B2/C1/C2 全部冇地面升降機！去九龍公園／海港城推車必出 A1 出口；去科學館／K11 建議行站內平路隧道往「尖東站」出閘！", carTip: "A1 出口升降機非常寬敞好推", toilet: "站內無廁所，行往尖東站或九龍公園", phone: "2881 8888" },
    { station: "旺角站", line: "荃灣綫", lifts: "C3 出口經朗豪坊商場升降機（或站內升降機往地面）", trap: "⚠️ 舊站地面出口極多樓梯兼極擠逼，推 BB 車去 MOKO 動樂園請直接搭東鐵綫到「旺角東站」（同一層平路入商場）！", carTip: "轉車人流極多，小心 BB 車轆", toilet: "朗豪坊商場內", phone: "2881 8888" },
    { station: "深水埗站", line: "荃灣綫", lifts: "A2 出口（北河街方向站外升降機）及 D2 出口（桂林街方向）", trap: "⚠️ 舊站只有兩部大堂↔地面升降機，週末較多人等；去深水埗公園共融遊樂場／深水埗體育館，搭屯馬綫或東涌綫去「南昌站」平路更寬敞！", carTip: "A2 出口升降機較新較少人排", toilet: "站內無廁所，往西九龍中心／深水埗公園", phone: "2881 8888" },
    { station: "荔枝角站", line: "荃灣綫", lifts: "A 及 D2 出口設升降機（D2 直達長沙灣廣場／D2 Place 方向）", trap: "B1/B2 出口有長扶手電梯，推 BB 車去荔枝角公園或美孚方向建議用 A 出口或搭至美孚站。", carTip: "大堂↔月台設升降機", toilet: "可往 D2 Place 商場", phone: "2881 8888" },
    { station: "九龍塘站", line: "觀塘綫", lifts: "C2 出口經又一城商場、H 出口（東鐵綫大堂同一層＋站外升降機）", trap: "觀塘綫與東鐵綫轉乘通道較長但全平有斜道，推 BB 車往又一城或九龍仔公園出 C2/H 最方便。", carTip: "東鐵大堂設有寬敞無障礙洗手間", toilet: "東鐵綫大堂已付費區", phone: "2926 7310" },
    { station: "黃大仙站", line: "觀塘綫", lifts: "B3 出口（近黃大仙中心北館地面升降機）及 D3 出口方向", trap: "⚠️ A/C/E 出口多為樓梯與扶手電梯，推車去摩士公園或黃大仙中心請鎖定 B3 出口升降機。", carTip: "大堂↔月台設升降機", toilet: "黃大仙中心商場內", phone: "2881 8888" },
    { station: "鑽石山站", line: "觀塘綫", lifts: "A1、A2、B 及 C2 出口（荷里活廣場升降機）", trap: "屯馬綫擴建後無障礙設施大幅升級！推車去南蓮園池或轉車往蒲崗村道行 C2/A1 均極方便。", carTip: "屯馬綫與觀塘綫均設多部大升降機", toilet: "大堂已付費區", phone: "2431 1588" },
    { station: "彩虹站", line: "觀塘綫", lifts: "C 出口（牛池灣街市／坪石方向站外升降機）", trap: "⚠️ A 出口（往坪石恐龍公園）要過馬路或上落隧道，推 BB 車行 C 出口搭 Lift 上地面較穩陣。", carTip: "大堂↔月台設升降機", toilet: "大堂層／牛池灣市政大廈", phone: "2881 8888" },
    { station: "九龍灣站", line: "觀塘綫", lifts: "B 出口（同一層平路天橋）、C 出口（港鐵升降機）、A 出口（德福廣場商場升降機）", trap: "去零碳天地、MegaBox 或九龍灣公園單車場，行 A 出口入德福廣場歎冷氣搭 Lift 或行 B 出口平路天橋均零梯級！", carTip: "架空站，月台往大堂升降機寬敞", toilet: "德福廣場商場內", phone: "2881 8888" },
    { station: "觀塘站", line: "觀塘綫", lifts: "A1 出口（港鐵升降機）、A2（APM 商場升降機）及 D2 出口（裕民坊升降機）", trap: "⚠️ B 出口往觀塘海濱方向多窄梯，推 BB 車行 A2 經 APM 或 C/D2 落地面再平路去觀塘海濱較安全。", carTip: "人潮極多，繁忙時間預留等 Lift 時間", toilet: "APM / 裕民坊商場內（設育嬰室）", phone: "2881 8888" },
    { station: "荃灣站", line: "荃灣綫", lifts: "A 及 D 出口（同一層平路）、A3（往愉景新城天橋）及 C 出口升降機", trap: "去 D·PARK 愉景新城行 A3 出口全程冷氣有蓋天橋無梯級，落大雨推 BB 車都唔會濕身！", carTip: "終點站月台寬敞，大堂與街道同一層", toilet: "D·PARK / 綠楊坊商場內", phone: "2881 8888" },

    // 東涌綫 & 將軍澳綫
    { station: "奧運站", line: "東涌綫", lifts: "A、B、C、D、E 出口均連接奧海城天橋及商場升降機", trap: "推 BB 車去大角咀體育館（C1 出口）或奧海城育嬰室全程平路天橋有升降機，極度友善。", carTip: "大堂↔月台設大升降機", toilet: "大堂已付費區及奧海城各層", phone: "2881 8888" },
    { station: "南昌站", line: "東涌綫", lifts: "A1、A2（V Walk 商場）、C、D 出口全線設大升降機", trap: "去深水埗公園共融遊樂場、深水埗體育館／圖書館行 A2 出口經 V Walk 平路出最舒服！", carTip: "屯馬綫月台升降機近前端（約第 1–3 卡）", toilet: "大堂已付費區及 V Walk 商場", phone: "2624 2801" },
    { station: "青衣站", line: "東涌綫", lifts: "A1、A2、B、C 出口直連青衣城商場升降機", trap: "去青衣公園或青衣東北公園均經青衣城商場大 Lift 落地面，全程有蓋好推！", carTip: "多層月台均設寬敞升降機", toilet: "青衣城各層設育嬰室", phone: "2881 8888" },
    { station: "東涌站", line: "東涌綫", lifts: "A、B、C 出口（同一層平路＋直連東薈城升降機）", trap: "全平新市鎮站！去東涌海濱、文東路體育館或轉 S1 巴士去民航處航空教育徑均零梯級。", carTip: "大堂與地面同一層，推車零難度", toilet: "大堂已付費區及東薈城", phone: "2881 8888" },
    { station: "油塘站", line: "將軍澳綫", lifts: "A1、A2（大本型商場升降機）、B1 出口", trap: "🚨 港鐵官方工程提示：油塘站 B2 出口往地面升降機正翻新（預計至 2027 年第 1 季），推 BB 車請改行 A1/A2 出口經大本型商場上落！", carTip: "對面月台轉車極方便", toilet: "大本型商場內", phone: "2927 3110" },
    { station: "調景嶺站", line: "將軍澳綫", lifts: "A1、A2、B 出口全線平路及大升降機", trap: "去調景嶺體育館 267㎡ 遊戲室及調景嶺圖書館行 A2 出口，3 分鐘全平有蓋到達！", carTip: "同月台輕鬆轉觀塘綫", toilet: "大堂層及都會駅商場", phone: "2881 8888" },
    { station: "將軍澳站", line: "將軍澳綫", lifts: "A1、A2、B1、B2、C 出口（PopCorn 商場）全部設大升降機或平路", trap: "全港最 BB 車友善車站之一！去香港單車館公園及將軍澳南海濱行 A2/B1 全程平坦。", carTip: "大堂與地面同一層", toilet: "大堂層及 PopCorn 育嬰室", phone: "2881 8888" },
    { station: "坑口站", line: "將軍澳綫", lifts: "A1、A2、B1、B2 出口（連理街／東港城）全線平路或升降機", trap: "去坑口體育館（花園主題遊戲室）或搭專巴往消防博物館，行 A1/B2 全平無障礙。", carTip: "大堂與地面同一層", toilet: "大堂層及東港城", phone: "2881 8888" },

    // 東鐵綫 & 屯馬綫
    { station: "沙田站", line: "東鐵綫", lifts: "A、B 出口（與新城市廣場／巴士總站同一層平路！）", trap: "出閘即同層直入新城市廣場，完全唔使等地面升降機！唯假日月台 Lift 上大堂較多人排。", carTip: "月台設多部升降機直上大堂", toilet: "大堂已付費區及新城市廣場", phone: "2605 3577" },
    { station: "大埔墟站", line: "東鐵綫", lifts: "A1、A2、A3、B 出口（大堂與巴士總站同一層平路＋斜道）", trap: "推 BB 車去香港鐵路博物館或大埔綜合大樓，出 A2 出口沿平路行人道行約 8 分鐘。", carTip: "大堂↔月台設升降機", toilet: "大堂已付費區", phone: "2658 7657" },
    { station: "啟德站", line: "屯馬綫", lifts: "A、B、C（AIRSIDE 商場）、D 出口全部設特大升降機", trap: "全新車站！去啟德體育園「五行童樂園」行 D 出口，去 AIRSIDE 換片食飯行 C 出口直接入商場。", carTip: "全新闊身升降機，極少排隊", toilet: "大堂已付費區", phone: "2445 2028" },
    { station: "尖東站", line: "屯馬綫", lifts: "J（K11 MUSEA）、K、L、N、P1、P2 出口設大量升降機", trap: "推 BB 車去尖沙咀科學館、星光大道或 K11 MUSEA，行尖東站比尖沙咀站舒服十倍！", carTip: "月台升降機位於中央（約第 3–5 卡）", toilet: "大堂已付費區", phone: "3471 5201" },
    { station: "荃灣西站", line: "屯馬綫", lifts: "A1、A2（荃灣廣場）、B1、C（海之戀）、D 出口全部設大升降機", trap: "去荃灣廣場免費 PLAY GARDEN 行 A2，去荃灣體育館及海濱單車徑行 D 出口，全程平路。", carTip: "月台升降機近尾端（約第 7–8 卡）", toilet: "大堂已付費區", phone: "2252 2801" },
    { station: "屯門站", line: "屯馬綫", lifts: "A、B（屯門公園）、C1–C3（V City）、D、F 出口全部設大升降機／斜道", trap: "去屯門公園共融遊樂場及屯門圖書館行 B 出口最直接，換片及搭 T·PARK 免費車行 C3 入 V City。", carTip: "月台升降機位於中央（約第 3–5 卡）", toilet: "大堂已付費區", phone: "2630 2801" },
    { station: "天水圍站", line: "屯馬綫", lifts: "A、B、C、D、E1–E3（屏山圖書館）全線設升降機及斜道", trap: "轉輕鐵去水知園／濕地公園只需落一層平路斜道轉輕鐵 705／706（低地台好推 BB 車）。", carTip: "大堂↔月台設升降機", toilet: "大堂已付費區", phone: "2296 2801" },
    { station: "元朗站", line: "屯馬綫", lifts: "F、G1、G2、H、J、K（YOHO MALL）全線設升降機／斜道", trap: "直連 YOHO MALL 形點，去元朗公園或南生圍均極順暢。", carTip: "月台升降機位於中央（約第 3–5 卡）", toilet: "大堂已付費區", phone: "2256 2801" },
    { station: "迪士尼站", line: "迪士尼綫", lifts: "A 出口（平路出站往樂園／R8 巴士站往迪欣湖）", trap: "🚨 港鐵官方工程提示：迪士尼站大堂↔月台升降機翻新中（預計至 2027 年第 1 季），推 BB 車上落月台請聯絡月台職員協助或使用寬闊扶手電梯／斜道。", carTip: "出發前可致電車站確認 Lift 恢復進度", toilet: "站外廣場及樂園外圍", phone: "2983 6809" }
  ];

  // ---------------- 5. 全港 20 大「星級育嬰室＋親子友善商場」速查 ----------------
  const NURSING_MALLS = [
    { name: "K11 MUSEA", district: "油尖旺區", region: "九龍", mtr: "尖東站 J 出口", features: ["獨立寬敞哺乳間（附梳化）", "暖奶器＋熱水機", "免費借用高級 BB 車"], note: "B2 及各樓層設藝術感育嬰室，7樓更有免費孔雀滑梯。" },
    { name: "海港城 Harbour City", district: "油尖旺區", region: "九龍", mtr: "尖沙咀站 A1／天星碼頭", features: ["海運大廈地下 KidX 親子專層", "多間獨立哺乳室＋家庭洗手間", "免費借用 BB 車"], note: "全港最強親子換片補給點之一，頂層有免費海運觀點大草坪。" },
    { name: "圓方 ELEMENTS", district: "油尖旺區", region: "九龍", mtr: "九龍站直達", features: ["極清靜寬敞獨立哺乳室", "雙人換片枱＋熱水", "直通西九文化區大草坪"], note: "人流比尖沙咀少，去西九草地野餐／踩車前最佳換片補給站。" },
    { name: "MOKO 新世紀廣場", district: "油尖旺區", region: "九龍", mtr: "旺角東站 D 出口", features: ["暖奶器＋蒸氣消毒機＋應急尿片", "兒童專用矮馬桶", "L3 免費 MOKO 動樂園"], note: "旺角區最企理舒適育嬰室，設備超貼心。" },
    { name: "奧海城 Olympian City", district: "油尖旺區", region: "九龍", mtr: "奧運站 D 出口", features: ["二期及三期多間獨立哺乳室", "暖奶熱水＋兒童洗手間", "近大角咀體育館／圖書館"], note: "大角咀放電食飯首選商場，走廊闊落超好推車。" },
    { name: "AIRSIDE（啟德）", district: "九龍城區", region: "九龍", mtr: "啟德站 C 出口", features: ["全新超寬敞多間隔哺乳室", "飲水機＋暖奶設施", "大電梯直達 6 樓草地"], note: "去啟德五行童樂園或車站廣場時，這裏換片最舒服！" },
    { name: "APM（觀塘）", district: "觀塘區", region: "九龍", mtr: "觀塘站 A2 出口", features: ["多層設獨立哺乳間＋熱水機", "免費借用 BB 車", "近觀塘海濱公園"], note: "九龍東最多家庭餐廳集中地，玩完海濱食晚飯換衫一流。" },
    { name: "V Walk（南昌）", district: "深水埗區", region: "九龍", mtr: "南昌站 A2 出口", features: ["潔淨獨立哺乳間＋熱水機", "緊鄰深水埗體育館及圖書館"], note: "玩深水埗公園水沙遊樂場後最佳洗手間／換衫／醫肚地點。" },
    { name: "太古廣場 Pacific Place", district: "中西區", region: "香港島", mtr: "金鐘站 F 出口", features: ["五星級寬敞獨立育嬰套房", "免費提供應急紙尿片／濕紙巾", "電梯直通香港公園"], note: "行香港公園或動植物公園時的頂級換片補給站。" },
    { name: "IFC 國際金融中心商場", district: "中西區", region: "香港島", mtr: "香港站 A/E/F 出口", features: ["極潔淨多格換片枱＋獨立哺乳間", "近展城館／海事博物館／金管局"], note: "中環親子遊必記育嬰點，出站全平天橋直達。" },
    { name: "太古城中心 Cityplaza", district: "東區", region: "香港島", mtr: "太古站 D2/E 出口", features: ["多層設寬敞育嬰室＋暖奶熱水", "免費借用 BB 車", "直通鰂魚涌公園滅火輪"], note: "港島東最齊全家庭商場，親子餐廳選擇極多。" },
    { name: "利園二期 Lee Garden Two", district: "灣仔區", region: "香港島", mtr: "銅鑼灣站 F1 出口", features: ["2 樓整層名牌兒童專區", "豪華私密哺乳室＋免費換片墊", "兒童專屬可愛洗手間"], note: "銅鑼灣推 BB 車避開人潮換片首選利園二期！" },
    { name: "圍方 The Wai（大圍）", district: "沙田區", region: "新界東", mtr: "大圍站 B 出口直達", features: ["2023 全新多間隔私密育嬰室", "濾水熱水機＋兒童洗手盆", "單車徑起點旁＋單車停泊場"], note: "大圍出發踩城門河單車徑前後最正嘅換片、充電及食飯基地！" },
    { name: "新城市廣場（沙田）", district: "沙田區", region: "新界東", mtr: "沙田站 A 出口", features: ["一期及三期均設大型育嬰室", "暖奶器＋飲水機＋兒童洗手盆", "同場兩大免費戶外樂園"], note: "週末人較多，三期（一田側）的育嬰室通常較少人排隊。" },
    { name: "PopCorn（將軍澳）", district: "西貢區", region: "新界東", mtr: "將軍澳站 C 出口", features: ["乾淨寬敞育嬰室＋熱水機", "鄰近單車館公園及將軍澳南海濱"], note: "將軍澳放電及踩跨灣單車徑必備餐飲換片基地。" },
    { name: "D·PARK 愉景新城", district: "荃灣區", region: "新界西", mtr: "荃灣站 A3 出口", features: ["全港著名親子主題商場", "海量獨立哺乳室＋免費借特色 BB 車", "兒童專屬矮洗手間"], note: "帶 0–3 歲 BB 出街容錯率最高的商場。" },
    { name: "荃灣廣場 Tsuen Wan Plaza", district: "荃灣區", region: "新界西", mtr: "荃灣西站 A2 出口", features: ["L5 免費 PLAY GARDEN 旁即有育嬰室", "暖奶熱水＋兒童洗手間"], note: "玩完 3 萬呎彩虹滑梯直接入內吹冷氣換衫。" },
    { name: "V City（屯門）", district: "屯門區", region: "新界西", mtr: "屯門站 C3/D 出口", features: ["乾淨舒適獨立哺乳間＋暖奶器", "直連屯門公園及 T·PARK 免費專車點"], note: "屯門親子遊完美起點與中轉站。" },
    { name: "YOHO MALL 形點", district: "元朗區", region: "新界西", mtr: "元朗站 K 出口", features: ["一期及二期設多間寬敞育嬰室", "暖奶熱水＋免費借用 BB 車", "地下設白鷺花園免費遊樂場"], note: "元朗區最齊全 BB 車友善商場。" },
    { name: "東薈城名店倉 Citygate", district: "離島區", region: "新界西", mtr: "東涌站 C 出口", features: ["新翼多間寬敞獨立哺乳室", "熱水機＋免費借用 BB 車", "近東涌海濱及迪欣湖轉車站"], note: "大嶼山親子一日遊必備冷氣補給及換片點！" }
  ];

  // ---------------- 6. 5 款互動出街執袋清單 ----------------
  const PACKING_LISTS = {
    basic: {
      title: "👶 幼兒日常出街必備（0–4歲）",
      items: [
        "紙尿片（每 2–3 小時 1 片＋多預 2 片）",
        "濕紙巾、乾紙巾及膠袋（裝污糟片／衫）",
        "替換衫褲至少 1 套（連口水肩）",
        "水樽（大人＋小朋友）及小食盒／米餅",
        "奶粉格／保溫熱水壺／哺乳巾（如適用）",
        "薄外套（商場、圖書館及康文署室內冷氣極凍！）",
        "BB 車掛勾、手提電風扇、防蚊貼／驅蚊水",
        "八達通、少量現金（坐街渡／小巴／街市）及急救膠布"
      ]
    },
    lcsd: {
      title: "🏛️ 康文署免費遊戲室／圖書館必備",
      items: [
        "大人及小朋友襪子（必備！無著襪嚴禁進入遊戲室！）",
        "出發前查好本 App「今日保養日」免白行",
        "預早 20–30 分鐘到場排隊攞籌",
        "薄長袖外套（體育館及圖書館冷氣偏大）",
        "輕便索袋裝除下來的鞋（方便快速入場）",
        "圖書證／環保袋（順便去隔離公共圖書館借繪本！）",
        "水樽（場內不可飲食，出門口即補水）"
      ]
    },
    water: {
      title: "🏖️ 玩水・沙池・海灘裝備",
      items: [
        "快乾泳衣／戲水衫＋全套乾爽替換衫褲（連底褲）",
        "大條速乾毛巾（或連帽斗篷浴巾）",
        "防水涼鞋／洞洞鞋（切忌波鞋濕晒難行）",
        "防水密實袋／大膠袋裝濕透衣物",
        "挖沙工具套裝（水桶、細鏟）",
        "兒童防曬霜、太陽帽及大量清水沖手腳",
        "屯門公園／深水埗公園／觀塘海濱均適用！"
      ]
    },
    bike: {
      title: "🚲 親子單車徑・平衡車・交通安全城",
      items: [
        "兒童頭盔（安全第一！）及護膝護肘",
        "合腳包頭運動鞋（切勿穿涼鞋拖鞋踩車）",
        "平衡車／滑板車＋摺疊車袋（搭港鐵需包好或符合尺寸）",
        "急救包（生理鹽水、消毒紙巾、卡通膠布）",
        "大量電解質飲品或清水＋抹汗毛巾",
        "少量現金／八達通（租車按金及士多補給）"
      ]
    },
    rainy: {
      title: "🌧️ 落雨天／室內展覽館備案",
      items: [
        "BB 車防雨透明罩（極重要！）",
        "成人雨傘／小朋友雨衣＋防水鞋套",
        "成人身份證（入 IFC 55 樓金管局必備）",
        "網上預約二維碼截圖（水知園／消防館／T·PARK／警隊館）",
        "襪子（方便隨時轉戰康文署免費室內遊戲室！）"
      ]
    }
  };

  // ---------------- 7. 11 個家長常用官方直達連結 ----------------
  const OFFICIAL_LINKS = [
    { title: "香港公共圖書館《兒童故事時間》每週最新表", desc: "即時查閱各區圖書館本週粵語／英語免費故事時間及主題", url: "https://www.hkpl.gov.hk/tc/extension-activities/event-category/39441/storytelling-for-children", tag: "免費故事" },
    { title: "港鐵官方「無障礙設施／升降機出口」查詢", desc: "出發前即時核實各港鐵站出入口升降機及最新維修工程", url: "https://www.mtr.com.hk/ch/customer/services/free_search.php", tag: "BB車必查" },
    { title: "康文署兒童遊戲室官方最新公告", desc: "核實臨時維修、翻新工程及每節開放時間表", url: "https://www.lcsd.gov.hk/tc/facilities/facilitieslist/facilities.php?ftid=15", tag: "防摸門釘" },
    { title: "康文署 SmartPLAY 康體通", desc: "報名親子體育活動、查詢泳池及公園設施", url: "https://www.smartplay.lcsd.gov.hk/home", tag: "官方系統" },
    { title: "水務署「水知園」免費網上預約", desc: "提前 30 日預約天水圍水知園及免費球幕影院", url: "https://www.h2opecentre.gov.hk/tc/book-your-visit/index.html", tag: "免費預約" },
    { title: "消防及救護教育中心暨博物館預約", desc: "將軍澳百勝角睇真消防車及救護車（免費）", url: "https://eform.cefs.gov.hk/form/fsd084/tc/", tag: "免費預約" },
    { title: "環保署 T·PARK [源·區] 免費預約", desc: "連同屯門 V City 免費穿梭巴及足浴池預約", url: "https://www.tpark.hk/tc/visit/", tag: "免費預約" },
    { title: "警隊博物館免費入場預約", desc: "山頂甘道舊灣仔峽警署互動博物館", url: "https://www.police.gov.hk/museum/tc/", tag: "免費預約" },
    { title: "香港天文台 9 天天氣及雷達圖", desc: "出發前睇實時降雨雷達決定去公園定室內", url: "https://www.hko.gov.hk/tc/index.html", tag: "天氣實況" },
    { title: "醫管局各區急症室實時輪候時間", desc: "小朋友突發唔舒服時即時查最近急症室輪候", url: "https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=235504&Lang=CHIB5", tag: "家長救急" },
    { title: "運輸署「香港出行易」交通查詢", desc: "查實時巴士到站時間及無障礙路線", url: "https://www.hkemobility.gov.hk/tc/route-search/pt", tag: "交通工具" }
  ];

  return {
    ITINERARIES,
    CYCLING_ROUTES,
    LIBRARY_STORYTIMES,
    MTR_LIFT_GUIDE,
    NURSING_MALLS,
    PACKING_LISTS,
    OFFICIAL_LINKS
  };
})();
