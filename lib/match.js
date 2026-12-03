/** 比對用：全形轉半形、小寫、去重音、去標點與空白 */
function norm(s) {
  return String(s || '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g, '');
}
function num(s) {
  var n = parseInt(String(s || '').normalize('NFKC').replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? null : n;
}
function year_(s) { var y = num(s); if (y == null) return null; if (y < 100) y += 2000; return y; }

/** 編輯距離（相鄰兩字對調算 1 次） */
function lev_(a, b) {
  if (a === b) return 0;
  var m = a.length, n = b.length, d = [], i, j;
  if (!m) return n; if (!n) return m;
  for (i = 0; i <= m; i++) { d[i] = [i]; }
  for (j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
    var c = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[m][n];
}
var CJK_ = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
/** 名字容許打錯幾個字：越長容許越多（最多 3 個字母） */
function allow_(s) {
  if (CJK_.test(s)) return s.length >= 4 ? 1 : 0;
  var L = s.length;
  return L <= 3 ? 0 : L <= 5 ? 1 : L <= 8 ? 2 : 3;
}
function near(x, y) {
  var a = norm(x), b = norm(y);
  if (!a || !b) return false;
  if (a === b) return true;
  var s = a.length <= b.length ? a : b, l = s === a ? b : a;
  if (s.length >= 5 && l.indexOf(s) >= 0) return true;   // New York / New York City
  return lev_(a, b) <= allow_(s);
}

/* 歌手：中英文名對照（同一位歌手的不同寫法，第一個是顯示用的名字） */
var ARTIST_ALIAS = [
  'Jay Chou,周杰倫,周杰伦,周董', 'JJ Lin,林俊傑,林俊杰', 'Mayday,五月天', 'Eason Chan,陳奕迅,陈奕迅', 'Jacky Cheung,張學友,张学友',
  'G.E.M.,GEM,鄧紫棋,邓紫棋', 'Jolin Tsai,蔡依林', 'WeiBird,韋禮安,韦礼安', 'Accusefive,告五人', 'Eric Chou,周興哲,周兴哲',
  'Crowd Lu,盧廣仲,卢广仲', 'No Party For Cao Dong,草東沒有派對,草东没有派对', 'Stefanie Sun,孫燕姿,孙燕姿', 'Faye Wong,王菲',
  'A-Lin,黃麗玲', 'Hebe Tien,田馥甄', 'S.H.E,SHE', 'Leehom Wang,王力宏', 'David Tao,陶喆', 'Khalil Fong,方大同',
  'Joker Xue,薛之謙,薛之谦', 'Hins Cheung,張敬軒,张敬轩', 'Sodagreen,蘇打綠,苏打绿', 'Wu Bai,伍佰', 'Jam Hsiao,蕭敬騰,萧敬腾',
  'Rainie Yang,楊丞琳,杨丞琳', 'Show Lo,羅志祥,罗志祥', 'Jay Park,朴宰范', 'Elva Hsiao,蕭亞軒,萧亚轩', 'Fish Leong,梁靜茹,梁静茹',
  'Della,丁噹,丁当', 'Tanya Chua,蔡健雅', 'Yoga Lin,林宥嘉', 'Cheer Chen,陳綺貞,陈绮贞', 'Deserts Chang,張懸,张悬',
  'Andy Lau,劉德華,刘德华', 'Leslie Cheung,張國榮,张国荣', 'Beyond', 'Joey Yung,容祖兒,容祖儿', 'Kay Tse,謝安琪,谢安琪',
  'MC Zhang Tian Fu,MC張天賦,張天賦', 'Mirror', 'Anson Lo,盧瀚霆', 'Tia Ray,袁婭維,袁娅维', 'Hua Chenyu,華晨宇,华晨宇',
  'Mao Buyi,毛不易', 'Zhou Shen,周深', 'Lala Hsu,徐佳瑩,徐佳莹', 'Eggplant Egg,茄子蛋', 'Sunset Rollercoaster,落日飛車,落日飞车',
  'Gary Chaw,曹格', 'Wanting,曲婉婷', 'Lin Yu Chun,林育群', 'Jackson Wang,王嘉爾,王嘉尔', 'Lay Zhang,張藝興,张艺兴',
  'BTS,防彈少年團,防弹少年团,방탄소년단', 'BLACKPINK,블랙핑크', 'TWICE,트와이스', 'NewJeans,뉴진스', 'IU,아이유', 'SEVENTEEN,세븐틴',
  'Stray Kids,스트레이 키즈', 'aespa,에스파', 'IVE,아이브', 'LE SSERAFIM,르세라핌', 'BIGBANG,빅뱅', 'EXO,엑소', 'Red Velvet,레드벨벳',
  'Jungkook,정국,田柾國', 'Jimin,지민', 'ROSÉ,Rose,로제', 'Jennie,제니', 'Lisa,리사', 'Taylor Swift,泰勒絲,泰勒丝', 'Bruno Mars,火星人布魯諾',
  'Kenshi Yonezu,米津玄師,米津玄师', 'YOASOBI,ヨアソビ', 'Official HIGE DANdism,Official髭男dism,ヒゲダン', 'Aimyon,あいみょん',
  'Fujii Kaze,藤井風,藤井风', 'Mrs. GREEN APPLE,ミセスグリーンアップル', 'Kenshi Yonezu,ハチ', 'Vaundy,バウンディ', 'King Gnu,キングヌー',
  'RADWIMPS,ラッドウィンプス', 'Ado,アド', 'LiSA,リサ', 'Utada Hikaru,宇多田ヒカル', 'Creepy Nuts,クリーピーナッツ'
];
var ARTIST_IDX_ = null;
function artistKey_(s) {
  if (!ARTIST_IDX_) {
    ARTIST_IDX_ = {};
    ARTIST_ALIAS.forEach(function (line) {
      var names = line.split(','); names.forEach(function (n) { if (norm(n)) ARTIST_IDX_[norm(n)] = names[0]; });
    });
  }
  return ARTIST_IDX_[norm(s)] || String(s || '');
}
/** 歌手比對：先換成同一個名字，再容許打錯字 */
function nearArtist(x, y) { return near(artistKey_(x), artistKey_(y)); }
/** 一邊是中日韓文、另一邊完全沒有時，視為無法比較（不扣分） */
function diffScript_(x, y) { return CJK_.test(norm(x)) !== CJK_.test(norm(y)); }

/* 國家：別名與中文 */
var COUNTRY_ALIAS = {
  'taiwan': 'tw,roc,republicofchina,台灣,臺灣,台湾', 'unitedstates': 'us,usa,america,unitedstatesofamerica,美國,美国',
  'unitedkingdom': 'uk,gb,greatbritain,britain,england,scotland,wales,northernireland,英國,英国',
  'southkorea': 'korea,republicofkorea,kr,韓國,南韓,韩国,대한민국,한국', 'japan': 'jp,日本', 'china': 'prc,mainlandchina,中國,中国,大陸',
  'hongkong': 'hk,香港', 'macau': 'macao,澳門,澳门', 'singapore': 'sg,新加坡', 'malaysia': '馬來西亞,马来西亚',
  'thailand': '泰國,泰国', 'philippines': 'ph,菲律賓,菲律宾', 'indonesia': '印尼,印度尼西亞', 'vietnam': 'vietnam,越南',
  'india': '印度', 'australia': 'au,澳洲,澳大利亞,澳大利亚', 'newzealand': 'nz,紐西蘭,新西兰', 'canada': '加拿大',
  'mexico': '墨西哥', 'brazil': 'brasil,巴西', 'argentina': '阿根廷', 'chile': '智利', 'colombia': '哥倫比亞',
  'peru': '秘魯', 'ireland': '愛爾蘭', 'france': '法國,法国', 'germany': 'deutschland,de,德國,德国',
  'switzerland': 'schweiz,suisse,svizzera,ch,瑞士', 'austria': 'osterreich,奧地利,奥地利', 'netherlands': 'holland,nederland,nl,荷蘭,荷兰',
  'belgium': 'belgique,belgie,比利時', 'spain': 'espana,西班牙', 'portugal': '葡萄牙', 'italy': 'italia,義大利,意大利',
  'sweden': 'sverige,瑞典', 'norway': 'norge,挪威', 'denmark': 'danmark,丹麥', 'finland': 'suomi,芬蘭', 'poland': 'polska,波蘭',
  'czechia': 'czechrepublic,捷克', 'hungary': '匈牙利', 'romania': '羅馬尼亞', 'greece': '希臘', 'turkey': 'turkiye,土耳其',
  'ukraine': '烏克蘭', 'unitedarabemirates': 'uae,阿聯,阿聯酋', 'saudiarabia': 'ksa,沙烏地阿拉伯', 'israel': '以色列',
  'southafrica': 'sa,南非', 'nigeria': '奈及利亞', 'kenya': '肯亞', 'egypt': '埃及', 'morocco': '摩洛哥'
};
/* 各國語言的國家名稱（Spotify 會用 App 的語言顯示地點） */
var COUNTRY_MORE = {
  'unitedstates': 'estadosunidos,eeuu,etatsunis,vereinigtestaaten,statiuniti,アメリカ,米国,미국',
  'unitedkingdom': 'reinounido,royaumeuni,vereinigteskonigreich,regnounito,inglaterra,イギリス,英国,영국',
  'southkorea': 'coreadelsur,coreedusud,sudkorea,coreadelsud,韓国,韓國,대한민국', 'japan': 'japon,japao,giappone,日本,일본',
  'china': 'chine,cina,中国,중국', 'taiwan': 'taiwan,台湾,대만', 'hongkong': '香港,홍콩', 'singapore': 'singapur,singapour,シンガポール,싱가포르',
  'malaysia': 'malasia,malaisie,マレーシア,말레이시아', 'thailand': 'tailandia,thailande,タイ,태국', 'philippines': 'filipinas,フィリピン,필리핀',
  'indonesia': 'indonesie,インドネシア,인도네시아', 'vietnam': 'vietnam,ベトナム,베트남', 'india': 'inde,インド,인도',
  'australia': 'australie,australien,オーストラリア,호주', 'newzealand': 'nuevazelanda,nouvellezelande,ニュージーランド,뉴질랜드',
  'canada': 'canada,カナダ,캐나다', 'mexico': 'mexique,mexiko,messico,メキシコ,멕시코', 'brazil': 'bresil,brasilien,ブラジル,브라질',
  'argentina': 'argentine,argentinien,アルゼンチン,아르헨티나', 'chile': 'chili,チリ,칠레', 'colombia': 'colombie,kolumbien,コロンビア,콜롬비아',
  'peru': 'perou,ペルー,페루', 'ireland': 'irlanda,irlande,irland,アイルランド,아일랜드', 'france': 'francia,frankreich,フランス,프랑스',
  'germany': 'alemania,allemagne,germania,alemanha,ドイツ,독일', 'switzerland': 'suiza,スイス,스위스', 'austria': 'autriche,oesterreich,オーストリア,오스트리아',
  'netherlands': 'paisesbajos,paysbas,niederlande,olanda,オランダ,네덜란드', 'belgium': 'belgica,belgien,ベルギー,벨기에', 'spain': 'espagne,spanien,spagna,espanha,スペイン,스페인',
  'portugal': 'ポルトガル,포르투갈', 'italy': 'italie,italien,イタリア,이탈리아', 'sweden': 'suecia,suede,schweden,スウェーデン,스웨덴',
  'norway': 'noruega,norvege,norwegen,ノルウェー,노르웨이', 'denmark': 'dinamarca,danemark,danemark,デンマーク,덴마크', 'finland': 'finlandia,finlande,フィンランド,핀란드',
  'poland': 'polonia,pologne,polen,ポーランド,폴란드', 'czechia': 'chequia,republicacheca,tchequie,tschechien,チェコ,체코', 'greece': 'grecia,grece,griechenland,ギリシャ,그리스',
  'turkey': 'turquia,turquie,turkei,トルコ,튀르키예,터키', 'unitedarabemirates': 'emiratosarabesunidos,アラブ首長国連邦,아랍에미리트',
  'southafrica': 'sudafrica,afriquedusud,南アフリカ,남아프리카공화국', 'egypt': 'egipto,egypte,エジプト,이집트', 'morocco': 'marruecos,maroc,モロッコ,모로코'
};
var COUNTRY_IDX_ = null;
function countryIdx_() {
  if (COUNTRY_IDX_) return COUNTRY_IDX_;
  COUNTRY_IDX_ = {};
  Object.keys(COUNTRY_ALIAS).forEach(function (k) {
    COUNTRY_IDX_[k] = k;
    COUNTRY_ALIAS[k].split(',').forEach(function (a) { COUNTRY_IDX_[norm(a)] = k; });
  });
  Object.keys(COUNTRY_MORE).forEach(function (k) {
    COUNTRY_MORE[k].split(',').forEach(function (a) { if (norm(a)) COUNTRY_IDX_[norm(a)] = k; });
  });
  return COUNTRY_IDX_;
}
/** 把國家名字轉成標準代號，拼錯一兩個字母也能認出來 */
function canonCountry(s) {
  var n = norm(s);
  if (!n) return '';
  var idx = countryIdx_();
  if (idx[n]) return idx[n];
  if (n.length < 4 || CJK_.test(n)) return n;
  var best = '', bd = 99;
  Object.keys(idx).forEach(function (k) {
    if (k.length < 4 || CJK_.test(k)) return;
    var dd = lev_(n, k);
    if (dd < bd) { bd = dd; best = idx[k]; }
  });
  var lim = n.length <= 6 ? 1 : n.length <= 10 ? 2 : 3;
  return bd <= lim ? best : n;
}
function sameCountry(x, y) {
  var a = canonCountry(x), b = canonCountry(y);
  if (!a || !b) return false;
  if (a === b) return true;
  if (COUNTRY_ALIAS[a] && COUNTRY_ALIAS[b]) return false;   // 兩個都是認得的國家，就要完全一樣
  return near(a, b);
}

/* 城市：各國語言和常見簡稱（第一個是標準名） */
var CITY_ALIAS = [
  'Taipei,台北,臺北,타이베이', 'New Taipei,新北', 'Taichung,台中,臺中', 'Kaohsiung,高雄', 'Tainan,台南,臺南', 'Taoyuan,桃園', 'Hsinchu,新竹',
  'Hong Kong,香港,홍콩', 'Macau,Macao,澳門', 'Tokyo,Tokio,Tóquio,東京,도쿄', 'Osaka,大阪,오사카', 'Kyoto,京都,교토', 'Yokohama,横浜,요코하마',
  'Nagoya,名古屋', 'Fukuoka,福岡,후쿠오카', 'Sapporo,札幌,삿포로', 'Seoul,Seúl,Séoul,首爾,首尔,ソウル,서울', 'Busan,Pusan,釜山,부산',
  'Incheon,仁川,인천', 'Beijing,Peking,Pekín,Pékin,北京,베이징', 'Shanghai,Shanghái,上海,상하이', 'Shenzhen,深圳', 'Guangzhou,Canton,廣州,广州',
  'Singapore,Singapur,Singapour,新加坡,シンガポール,싱가포르', 'Kuala Lumpur,KL,吉隆坡,쿠알라룸푸르', 'Bangkok,Bangkoc,曼谷,バンコク,방콕,กรุงเทพ',
  'Manila,馬尼拉,마닐라', 'Jakarta,Yakarta,雅加達,자카르타', 'Ho Chi Minh City,HCMC,Saigon,Sài Gòn,胡志明市,호찌민', 'Hanoi,Hà Nội,河內,河内,하노이',
  'Mumbai,Bombay,孟買', 'New Delhi,Delhi,新德里', 'Bangalore,Bengaluru',
  'Sydney,Sídney,雪梨,悉尼,シドニー,시드니', 'Melbourne,墨爾本,墨尔本,メルボルン,멜버른', 'Brisbane,布里斯本', 'Perth,珀斯', 'Auckland,奧克蘭,奥克兰',
  'London,Londres,Londra,Londen,倫敦,伦敦,ロンドン,런던', 'Manchester,曼徹斯特', 'Edinburgh,Edimburgo,愛丁堡', 'Dublin,Dublín,都柏林',
  'Paris,París,Parigi,巴黎,パリ,파리', 'Lyon,Lyons,Lione,里昂', 'Marseille,Marsella,Marsiglia,馬賽',
  'Berlin,Berlín,Berlino,柏林,ベルリン,베를린', 'Munich,München,Múnich,Monaco di Baviera,慕尼黑,ミュンヘン,뮌헨', 'Hamburg,Hamburgo,Amburgo,漢堡',
  'Cologne,Köln,Colonia,科隆', 'Frankfurt,Fráncfort,Francoforte,法蘭克福', 'Vienna,Wien,Viena,Vienne,維也納,维也纳,ウィーン,빈',
  'Zurich,Zürich,Zúrich,蘇黎世,苏黎世,チューリッヒ', 'Geneva,Genève,Genf,Ginebra,Ginevra,日內瓦', 'Lucerne,Luzern,Lucerna,琉森,盧森',
  'Amsterdam,Ámsterdam,阿姆斯特丹,암스테르담', 'The Hague,Den Haag,La Haya,海牙', 'Rotterdam,鹿特丹', 'Brussels,Bruxelles,Brussel,Bruselas,Bruxelas,布魯塞爾',
  'Copenhagen,København,Copenhague,Kopenhagen,哥本哈根', 'Stockholm,Estocolmo,斯德哥爾摩', 'Oslo,奧斯陸', 'Helsinki,Helsingfors,赫爾辛基',
  'Gothenburg,Göteborg,哥德堡', 'Warsaw,Warszawa,Varsovia,Varsovie,華沙', 'Krakow,Kraków,Cracovia,克拉科夫', 'Prague,Praha,Praga,Prag,布拉格',
  'Budapest,布達佩斯', 'Athens,Athína,Atenas,Athènes,Atene,雅典', 'Istanbul,Estambul,İstanbul,伊斯坦堡', 'Lisbon,Lisboa,Lisbonne,Lissabon,里斯本',
  'Porto,Oporto,波多', 'Madrid,馬德里,马德里,マドリード,마드리드', 'Barcelona,Barcelone,巴塞隆納,巴塞罗那,バルセロナ,바르셀로나', 'Valencia,Valence,瓦倫西亞',
  'Seville,Sevilla,Séville,塞維亞', 'Rome,Roma,Rom,羅馬,罗马,ローマ,로마', 'Milan,Milano,Milán,Mailand,米蘭,米兰,ミラノ,밀라노', 'Naples,Napoli,Nápoles,Neapel,那不勒斯',
  'Florence,Firenze,Florencia,Florenz,佛羅倫斯', 'Venice,Venezia,Venecia,Venedig,威尼斯', 'Turin,Torino,Turín,都靈', 'Moscow,Moskva,Moscú,Moscou,莫斯科',
  'Dubai,Dubái,杜拜,迪拜', 'Cairo,El Cairo,Le Caire,開羅', 'Johannesburg,Joburg,約翰尼斯堡', 'Cape Town,Ciudad del Cabo,Le Cap,開普敦',
  'New York,New York City,NYC,Nueva York,紐約,纽约,ニューヨーク,뉴욕', 'Los Angeles,LA,洛杉磯,洛杉矶,ロサンゼルス,로스앤젤레스', 'San Francisco,SF,舊金山,旧金山',
  'Chicago,芝加哥', 'Seattle,西雅圖', 'Boston,波士頓', 'Miami,邁阿密', 'Washington,Washington DC,華盛頓', 'Toronto,多倫多,多伦多', 'Vancouver,溫哥華,温哥华',
  'Montreal,Montréal,蒙特婁', 'Mexico City,Ciudad de México,CDMX,Mexico DF,墨西哥城', 'Guadalajara', 'Monterrey', 'Bogota,Bogotá,波哥大',
  'Medellin,Medellín,麥德林', 'Lima,利馬', 'Santiago,Santiago de Chile,聖地牙哥', 'Buenos Aires,CABA,布宜諾斯艾利斯', 'Sao Paulo,São Paulo,聖保羅,圣保罗',
  'Rio de Janeiro,Rio,里約熱內盧', 'Montevideo,蒙特維多', 'Quito,基多', 'Caracas,卡拉卡斯'
];
var CITY_IDX_ = null;
function cityKey_(s) {
  if (!CITY_IDX_) {
    CITY_IDX_ = {};
    CITY_ALIAS.forEach(function (line) {
      var names = line.split(','); names.forEach(function (n) { if (norm(n)) CITY_IDX_[norm(n)] = names[0]; });
    });
  }
  return CITY_IDX_[norm(s)] || String(s || '');
}
function nearCity(x, y) { return near(cityKey_(x), cityKey_(y)); }

/** A 看到的 Twin 資料 vs B 自己的資料，回傳 [得分, 可比對總分, 理由, 國家不符, 衝突, 核心是否對上] */
function oneWay(a, b) {
  var got = 0, max = 0, why = [], bad = [], badCountry = false, core = 0, coreMax = 0;
  if (norm(a.tw_country) && norm(b.my_country)) {
    max += 10; coreMax++;
    if (sameCountry(a.tw_country, b.my_country)) { got += 10; why.push('國家'); core++; } else { badCountry = true; bad.push('國家不同'); }
  }
  if (norm(a.tw_city) && norm(b.my_city)) {
    max += 10; coreMax++;
    if (nearCity(a.tw_city, b.my_city)) { got += 10; why.push('城市'); core++; } else bad.push('城市不同');
  }
  var ax = num(a.tw_age), bx = num(b.my_age);
  if (ax != null && bx != null) {
    max += 10; coreMax++;
    var dx = Math.abs(ax - bx);
    if (dx === 0) { got += 10; why.push('年齡'); core++; }
    else if (dx === 1) { got += 7; why.push('年齡差 1'); core++; }
    else if (dx === 2) { got += 4; why.push('年齡差 2'); }
    else bad.push('年齡不符');
  }
  if (norm(a.tw_sign) && norm(b.my_sign)) {
    max += 8;
    if (norm(a.tw_sign) === norm(b.my_sign)) { got += 8; why.push('星座'); } else bad.push('星座不同');
  }
  var ay = year_(a.tw_joined_y), by = year_(b.my_joined_y);
  if (ay != null && by != null) {
    max += 10;
    if (ay === by) {
      if (norm(a.tw_joined_m) && norm(a.tw_joined_m) === norm(b.my_joined_m)) { got += 10; why.push('加入年月'); }
      else { got += 6; why.push('加入年份'); }
    } else if (Math.abs(ay - by) === 1) { got += 3; why.push('加入年份差 1'); }
    else bad.push('加入年份不符');
  }
  // 「這個方向對得上」：國家對，而且城市或年齡也對
  var verified = !badCountry && core >= 2 && why.indexOf('國家') >= 0;
  return [got, max, why, badCountry, bad, verified];
}

/** 雙方「How you're connected」頁面上的內容是一樣的，權重最高 */
function shared(a, b) {
  var got = 0, max = 0, why = [], bad = [];
  var A = [a.link_a, a.link_b].filter(function (x) { return norm(x); });
  var B = [b.link_a, b.link_b].filter(function (x) { return norm(x); });
  if (A.length && B.length) {
    max += 30;
    var used = [], hit = 0;
    A.forEach(function (x) {
      for (var j = 0; j < B.length; j++) if (!used[j] && nearArtist(x, B[j])) { used[j] = 1; hit++; return; }
    });
    var pairs = Math.min(A.length, B.length);
    got += Math.round(hit / Math.max(pairs, 2) * 30);
    if (hit) why.push('串連藝人 ' + hit + ' 位相同');
    if (hit < pairs) bad.push('串連藝人不同');
    if (A.length === 2 && B.length === 2 && hit < 2) why.cap = true;
  }
  if (norm(a.song) && norm(b.song) && !diffScript_(a.song, b.song)) {
    max += 14;
    if (near(a.song, b.song)) { got += 14; why.push('共同重播歌曲'); } else bad.push('歌曲不同');
  }
  if (norm(a.song_artist) && norm(b.song_artist) && !diffScript_(artistKey_(a.song_artist), artistKey_(b.song_artist))) {
    max += 4;
    if (nearArtist(a.song_artist, b.song_artist)) { got += 4; why.push('歌手相同'); }
  }
  var an = num(a.shared_n), bn = num(b.shared_n);
  if (an != null && bn != null) {
    max += 8;
    if (an === bn) { got += 8; why.push('共同藝人數'); }
    else if (Math.abs(an - bn) === 1) { got += 4; why.push('共同藝人數差 1'); }
    else bad.push('共同藝人數不符');
  }
  var ap = num(a.song_plays), bp = num(b.song_plays);
  if (ap != null && bp != null) {
    max += 4;
    if (ap === bp) { got += 4; why.push('播放次數'); }
    else if (Math.abs(ap - bp) <= 2) { got += 2; why.push('播放次數相近'); }
    else bad.push('播放次數不符');
  }
  return [got, max, why, bad];
}

function score(a, b) {
  // Spotify 規定 Twin 一定在另一個國家
  if (sameCountry(a.my_country, b.my_country)) return null;
  var p = [oneWay(a, b), oneWay(b, a), shared(a, b)];
  var got = p[0][0] + p[1][0] + p[2][0];
  var max = p[0][1] + p[1][1] + p[2][1];
  if (max < MIN_BASIS) return null;
  var pct = Math.round(got / Math.max(max, FULL) * 100);
  var twoWay = p[0][5] && p[1][5];
  if (p[2][2].cap) pct = Math.min(pct, 60);
  if (p[0][3] || p[1][3]) pct = Math.min(pct, 55);   // 國家對不上，就不給 IG
  if (!twoWay) pct = Math.min(pct, LIKELY - 5);      // 只有雙向都對上才會顯示 IG
  return {
    pct: pct,
    twoWay: twoWay,
    why: { you: p[0][2], them: p[1][2], both: p[2][2] },
    bad: { you: p[0][4], them: p[1][4], both: p[2][3] }
  };
}

/** 「有人在找我嗎？」：別人看到的 Twin 資料 vs 我本人 */
function seekScore(r, me) {
  if (sameCountry(r.my_country, me.my_country)) return null;
  var o = oneWay(r, me);
  var got = o[0], max = o[1], why = o[2].slice();
  var A = [r.link_a, r.link_b].filter(function (x) { return norm(x); });
  var B = [me.link_a, me.link_b].filter(function (x) { return norm(x); });
  if (A.length && B.length) {
    max += 30; var used = [], hit = 0;
    A.forEach(function (x) { for (var j = 0; j < B.length; j++) if (!used[j] && nearArtist(x, B[j])) { used[j] = 1; hit++; return; } });
    got += Math.round(hit / Math.max(Math.min(A.length, B.length), 2) * 30);
    if (hit) why.push('串連藝人 ' + hit + ' 位相同');
  }
  if (max < 20 || o[3]) return null;
  return { pct: Math.round(got / Math.max(max, 38) * 100), why: why };
}

/* ---------- 列表 ---------- */
var LIKELY = 75, MIN_BASIS = 45, SHOW = 30, FULL = 100, MAIL_MIN = 90;

/** rows: [{ig, d}]；回傳最多 8 筆；不到 3 筆時補上最接近的人（far） */
function matchesFor(me, meIg, rows) {
  var list = [];
  rows.forEach(function (r) {
    if (r.ig === meIg) return;
    var s = score(me, r.d);
    if (!s || s.pct < 10) return;
    var likely = s.pct >= LIKELY;
    list.push({
      pct: s.pct, likely: likely, twoWay: s.twoWay, far: s.pct < SHOW,
      why: s.why, bad: s.bad,
      ig: likely ? r.ig : '',
      who: {
        city: r.d.my_city, country: r.d.my_country, age: r.d.my_age, sign: r.d.my_sign,
        joined: [r.d.my_joined_m, r.d.my_joined_y].filter(String).join(' ')
      }
    });
  });
  list.sort(function (x, y) { return y.pct - x.pct; });
  var main = list.filter(function (m) { return !m.far; }).slice(0, 8);
  if (main.length < 3) main = main.concat(list.filter(function (m) { return m.far; }).slice(0, 3 - main.length));
  return main;
}

function seekFor(me, rows) {
  var out = [];
  rows.forEach(function (r) {
    var s = seekScore(r.d, me);
    if (!s || s.pct < 40) return;
    out.push({ pct: s.pct, why: s.why, from: { city: r.d.my_city, country: r.d.my_country } });
  });
  out.sort(function (x, y) { return y.pct - x.pct; });
  return { count: out.length, top: out.slice(0, 3) };
}

function board(rows) {
  function tally(keys, artist) {
    var groups = {}, list = [];
    rows.forEach(function (r) {
      var seen = {};
      keys.forEach(function (k) {
        var label = String(r.d[k] || '').trim();
        if (artist) label = artistKey_(label);
        var key = norm(label);
        if (!key) return;
        var g = groups[key];
        if (!g) { for (var i = 0; i < list.length && !g; i++) if (near(list[i].name, label)) g = list[i]; }
        if (!g) { g = { name: label, n: 0 }; list.push(g); }
        groups[key] = g;
        if (seen[g.name]) return;
        seen[g.name] = 1; g.n++;
      });
    });
    return list.sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
  }
  return { total: rows.length, top1: tally(['top1'], 1), top12: tally(['top1', 'top2'], 1), song: tally(['top_song'], 0) };
}

function sameTop(me, rows) {
  if (!norm(me.top1)) return 0;
  return rows.filter(function (r) { return nearArtist(r.d.top1, me.top1); }).length;
}

var FIELDS = ['my_city', 'my_country', 'my_age', 'my_sign', 'my_joined_y', 'my_joined_m',
  'tw_city', 'tw_country', 'tw_age', 'tw_sign', 'tw_joined_y', 'tw_joined_m',
  'link_a', 'link_b', 'shared_n', 'song', 'song_artist', 'song_plays',
  'top1', 'top2', 'top_song', 'email', 'persona_ok'];
function cleanIg(s) {
  return String(s || '').normalize('NFKC').trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30);
}
function clean(raw) {
  var d = {};
  FIELDS.forEach(function (k) {
    d[k] = raw && raw[k] != null ? String(raw[k]).normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  });
  var em = d.email.toLowerCase().replace(/\s/g, '');
  d.email = /^[^@]+@[^@]+\.[a-z]{2,}$/.test(em) && em.length <= 100 ? em : '';
  d.persona_ok = /^(1|true|on|yes)$/i.test(d.persona_ok) ? '1' : '';
  return d;
}

/* ---------- 音樂人格：不是 Wrapped 配給你的那位，但喜歡同樣的藝人 ---------- */
function personaSet_(d) {
  var out = {};
  [['top1', 3], ['top2', 3], ['link_a', 2], ['link_b', 2], ['song_artist', 1]].forEach(function (p) {
    var v = d[p[0]]; if (!norm(v)) return;
    var k = artistKey_(v), nk = norm(k);
    if (!out[nk] || out[nk].w < p[1]) out[nk] = { name: k, w: p[1] };
  });
  return out;
}
function personaScore(a, b) {
  var A = personaSet_(a), B = personaSet_(b), pts = 0, shared = [];
  Object.keys(A).forEach(function (k) {
    var hit = B[k] ? k : Object.keys(B).find(function (j) { return near(k, j); });
    if (hit) { pts += Math.min(A[k].w, B[hit].w); shared.push(A[k].name); }
  });
  if (norm(a.top_song) && norm(b.top_song) && near(a.top_song, b.top_song)) { pts += 2; shared.push('♪ ' + a.top_song); }
  return { pts: pts, shared: shared };
}
function personaFor(me, meIg, rows, skip) {
  var out = [];
  rows.forEach(function (r) {
    if (r.ig === meIg || (skip && skip[r.ig])) return;
    var s = personaScore(me, r.d);
    if (s.pts < 2) return;
    var both = me.persona_ok && r.d.persona_ok;
    out.push({ pts: s.pts, shared: s.shared, ig: both ? r.ig : '', who: { city: r.d.my_city, country: r.d.my_country } });
  });
  out.sort(function (x, y) { return y.pts - x.pts; });
  return out.slice(0, 6);
}

module.exports = { norm: norm, near: near, nearArtist: nearArtist, nearCity: nearCity, artistKey_: artistKey_, cityKey_: cityKey_,
  canonCountry: canonCountry, sameCountry: sameCountry, score: score, seekScore: seekScore, matchesFor: matchesFor, seekFor: seekFor,
  board: board, sameTop: sameTop, personaScore: personaScore, personaFor: personaFor, clean: clean, cleanIg: cleanIg, LIKELY: LIKELY, MAIL_MIN: MAIL_MIN };
