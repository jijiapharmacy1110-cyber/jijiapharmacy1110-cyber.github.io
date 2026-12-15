// 產生種子資料 app/src/seed-data.json
// - members、products（類別導覽）、settings：取自現行正式站（已公開的內容與既有翻譯）
// - species：查證過的物種資料（data-research/species.json，附來源）。
//   正式匯入時一律 reviewed=false，必須由店家在後台審核後才公開。
//   只有「展示版」(--demo) 會設為已審核，並在畫面上標示「開發測試資料」。
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const species = read('data-research/species.json');
const products = read('data-research/legacy-products.json');
const NOW = '2026-12-15T12:00:00.000Z';
const wf = (pub) => ({ visible: true, reviewed: pub, publishAt: '', unpublishAt: '', createdAt: NOW, updatedAt: NOW, updatedBy: 'seed' });

const photo = (src, w, h, zh, en, ja) => ({ src: 'assets/' + src, w, h, alt: { zh, en, ja } });
const members = [
  { id: 'jidu', slug: 'jidu', name: '吉多', role: '董事長', order: 10, autoplay: true,
    intro: '白色蓬鬆的毛、圓圓的臉，就是我們的貓咪董事長吉多。趴在軟墊上的模樣，也很有董事長的架勢。',
    translations: { en: { name: 'Jiduo', role: 'Chairman', intro: 'With fluffy white fur and a round face, Chairman Jiduo looks every bit the part, even when stretched out on a cushion.', reviewed: true },
      ja: { name: 'ジードゥオ', role: '会長', intro: 'ふわふわの白い毛と丸い顔が目印のジードゥオ会長。クッションに寝そべる姿にも、どこか貫禄があります。', reviewed: true } },
    photos: [photo('jidu.jpg', 1536, 864, '吉多趴在坐墊上', 'Jiduo lying on a cushion', 'クッションの上でくつろぐジードゥオ'),
      photo('jidu-sitting.jpg', 1536, 864, '吉多坐在椅子旁', 'Jiduo sitting beside a chair', '椅子のそばに座るジードゥオ'),
      photo('jidu-sofa.jpg', 864, 1536, '吉多在沙發上休息', 'Jiduo resting on the sofa', 'ソファで休むジードゥオ')] },
  { id: 'xiduo', slug: 'xiduo', name: '喜多', role: '經理', order: 20, autoplay: true,
    intro: '一身虎斑紋、明亮的眼睛，這位是吉佳的貓咪經理喜多。從照片裡認識牠，也看看牠自在休息的日常。',
    translations: { en: { name: 'Xiduo', role: 'Manager', intro: 'Meet Manager Xiduo, a bright-eyed tabby. These photos catch Xiduo off duty and taking life at an easy pace.', reviewed: true },
      ja: { name: 'シードゥオ', role: 'マネージャー', intro: 'くっきりした縞模様と明るい瞳が特徴のシードゥオ。写真で、マネージャーののんびりした日常をのぞいてみてください。', reviewed: true } },
    photos: [photo('xiduo.jpg', 864, 1536, '喜多坐在花朵床單上', 'Xiduo sitting on floral bedding', '花柄のシーツの上に座るシードゥオ'),
      photo('xiduo-window.jpg', 1152, 1536, '喜多在窗邊看向鏡頭', 'Xiduo looking at the camera by a window', '窓辺でカメラを見るシードゥオ'),
      photo('xiduo-closeup.jpg', 1152, 1536, '喜多抬頭的近照', 'Close-up of Xiduo looking up', '顔を上げたシードゥオのアップ'),
      photo('xiduo-rest.jpg', 864, 1536, '喜多蓋著被子休息', 'Xiduo resting under a blanket', '毛布に入って休むシードゥオ')] },
  { id: 'lulu', slug: 'lulu', name: '嚕嚕', role: '店長', order: 30, autoplay: true,
    intro: '戴著藍色項圈、抬頭看向鏡頭的嚕嚕，是大家熟悉的貓咪店長，也是吉佳親切的一面。',
    translations: { en: { name: 'Lulu', role: 'Store manager', intro: 'Blue collar on and face tilted toward the camera, Lulu is our much-loved cat store manager and a friendly face at Jijia.', reviewed: true },
      ja: { name: 'ルル', role: '店長', intro: '青い首輪をつけてカメラを見上げるルルは、皆さまにおなじみの猫店長。吉佳の親しみやすさを伝える存在です。', reviewed: true } },
    photos: [photo('lulu-portrait.jpg', 864, 1536, '嚕嚕戴著藍色項圈', 'Lulu wearing a blue collar', '青い首輪をつけたルル'),
      photo('lulu-nap.jpg', 1536, 796, '嚕嚕午睡時光', 'Lulu at nap time', 'お昼寝中のルル'),
      photo('lulu-sun.jpg', 864, 1536, '陽光下的嚕嚕', 'Lulu in the sunshine', '日なたのルル'),
      photo('lulu-curious.jpg', 1536, 864, '嚕嚕好奇地看向鏡頭', 'Lulu looking curiously at the camera', '興味津々でカメラを見るルル')] },
  {id:'oululu',slug:'oululu',name:'歐嚕嚕',role:'副店長',order:40,autoplay:true,
    intro:'歐嚕嚕是我們從臺北市動物之家領養的美短捲耳貓，是個怕生的男生。目前他只親近嚕嚕和店裡的夥伴。之後，他會在二樓慢慢熟悉新環境。遇見他時，請留點距離，讓他自己決定何時靠近。',
    translations:{
      en:{name:'Oululu',role:'Assistant store manager',reviewed:true,intro:'We adopted Oululu, a shy male American Shorthair with curled ears, from the Taipei Animal Shelter. For now, he only feels comfortable with Lulu and our staff. He’ll have time to settle in upstairs. If you see him, please give him space and let him come to you.'},
      ja:{name:'オウルル',role:'副店長',reviewed:true,intro:'台北市動物之家から迎えたオウルルは、くるんと反った耳が特徴のアメリカンショートヘアの男の子です。人見知りで、今はルルとスタッフにだけ心を許しています。これから2階で少しずつ新しい環境に慣れていく予定です。見かけても、そっと見守ってください。'}
    },photos:[]},
].map((m) => ({ ...wf(true), ...m }));

const poses = {
  jidu:['趴著休息|resting|くつろぐ','端坐|sitting upright|座っている','窩在靠墊上|on a cushion|クッションの上の'],
  xiduo:['縮起前腳|with paws tucked in|前足をしまった','抬頭|looking up|見上げる','休息|resting|休んでいる','看向鏡頭|looking at the camera|カメラを見つめる'],
  lulu:['抬頭望著鏡頭|looking up|見上げる','午睡|napping|お昼寝中の','好奇地張望|looking curious|興味津々の','在窗光下休息|resting in the light|日差しを浴びる'],
  oululu:['側身望向鏡頭|looking at the camera|こちらを見つめる','低頭探看|peeking up|上目遣いの','側躺休息|lying on his side|横になった','坐著瞇起眼睛|sitting with sleepy eyes|目を細める']
};
for (const m of members) m.photos=poses[m.id].map((line,i)=>{
  const [zh,en,ja]=line.split('|');
  return photo('portraits/'+m.id+'-'+i+'.webp',600,600,m.name+zh,m.translations.en.name+' '+en,ja+m.translations.ja.name);
});
const prod = products.map((p, i) => ({ ...wf(true), id: 'legacy-' + p.code.toLowerCase(), code: p.code, floor: p.floor, category: p.category, name: p.name, brand: '', summary: p.summary, spec: '', species: '', status: '', price: '', notice: p.notice, images: [], featured: p.featured, inquirable: true, order: p.order,
  translations: { en: { ...clean(p.en), reviewed: true }, ja: { ...clean(p.ja), reviewed: true } } }));
function clean(o) { const r = {}; for (const [k, v] of Object.entries(o)) if (v) r[k] = v; return r; }

const GROUP = { reptile: '爬蟲類', amphibian: '兩棲類', arthropod: '節肢動物', invertebrate: '節肢動物', fish: '魚類', marine: '魚類', coral: '刺胞動物', cnidarian: '刺胞動物' };
const sp = (demo) => species.map((s, i) => ({ ...wf(demo), id: s.slug, slug: s.slug, name: s.name_zh, scientificName: s.scientific, group: GROUP[s.category] || '其他', family: [s.family_zh, s.family].filter(Boolean).join('　'),
  intro: s.intro_zh, origin: s.distribution_zh, habitat: s.habitat_zh, diet: s.diet_zh, size: s.adult_size_zh, behavior: s.behavior_zh, conservation: s.conservation_zh, images: [], order: (i + 1) * 10,
  sources: s.sources.map((x) => ({ title: x.title, url: x.url, checkedAt: x.accessed })),
  unverified: s.unverified || [],
  translations: Object.fromEntries(['en', 'ja'].map((l) => [l, { name: s['name_' + l], family: s.family, intro: s['intro_' + l], origin: s['distribution_' + l], habitat: s['habitat_' + l], diet: s['diet_' + l], size: s['adult_size_' + l], behavior: s['behavior_' + l], conservation: s['conservation_' + l], reviewed: demo }])) }));

const settings = [{ id: 'site', values: {}, translations: {}, updatedAt: NOW }, { id: 'home', values: { showFloors: true, showMembers: true, showZukan: true, showProducts: true, showNews: true }, translations: {}, updatedAt: NOW }];

const base = { members, products: prod, settings };
writeFileSync(new URL('app/src/seed-data.json', root), JSON.stringify({ ...base, species: sp(false) }, null, 1));
// 展示版：物種標為已審核，並加一則明確標示的測試消息
writeFileSync(new URL('app/src/seed-demo.json', root), JSON.stringify({ ...base, species: sp(true),
  news: [{ ...wf(true), id: 'demo-news-1', title: '【開發測試資料】網站改版預覽', date: '2026-12-15', body: '這是改版預覽用的測試消息，不是正式公告。正式上線前會刪除。', images: [], link: '', pinned: false,
    translations: { en: { title: '[Test data] Website redesign preview', body: 'This is a test entry for the redesign preview, not a real announcement.', reviewed: true }, ja: { title: '【テストデータ】サイトリニューアルのプレビュー', body: 'リニューアル確認用のテスト記事です。正式なお知らせではありません。', reviewed: true } } }],
  admins: [{ id: 'demo-admin', role: 'owner', email: 'demo@jijia.test' }] }, null, 1));
console.log('seed written', members.length, prod.length, species.length);
