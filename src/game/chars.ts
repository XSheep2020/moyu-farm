import type { CropId } from './data'

export type CharId = 'zhou' | 'xiang' | 'gui' | 'wu' | 'tang' | 'chen'

export interface CharDef {
  id: CharId
  icon: string
  nameZh: string
  nameEn: string
  jobZh: string
  jobEn: string
  /** 只收这几种作物，且出价高于市集 */
  prefs: CropId[]
  greetZh: string
  greetEn: string
  /** 四段好感剧情：陌生 / 熟人 / 朋友 / 知己 */
  storyZh: [string, string, string, string]
  storyEn: [string, string, string, string]
}

/** 聊天冷却：8 分钟 */
export const CHAT_CD_MS = 480_000
/** 好感达到此值才肯收货 */
export const DEAL_AFF = 20
/** 送一件偏好作物加的好感 */
export const GIFT_AFF = 10

export const AFF_TIERS = [
  { at: 0, zh: '陌生', en: 'Stranger' },
  { at: 20, zh: '熟人', en: 'Acquaintance' },
  { at: 45, zh: '朋友', en: 'Friend' },
  { at: 75, zh: '知己', en: 'Confidant' },
]

export function tierOf(aff: number): number {
  let t = 0
  AFF_TIERS.forEach((x, i) => {
    if (aff >= x.at) t = i
  })
  return t
}

const CHARS_A: CharDef[] = [
  {
    id: 'zhou',
    icon: '🍲',
    nameZh: '老周',
    nameEn: 'Old Zhou',
    jobZh: '「食味轩」餐厅主厨',
    jobEn: 'head chef, Shiwei Xuan',
    prefs: ['bamboo', 'lotus', 'cabbage', 'garlic', 'wintershoot'],
    greetZh: '今天怎么有空来后厨？',
    greetEn: 'What brings you to my kitchen today?',
    storyZh: [
      '老周颠着勺没抬眼：「我们有固定供应商。新面孔？留个样品再走吧。」',
      '老周尝了你带的春笋，眉毛一抬：「还行。下回带更新鲜的，我出公道价。」',
      '收档后老周给你倒了杯茶：「我当年也挑着菜到处求人收。你这批货，我包了。」',
      '老周把新菜单拍在桌上，头一道菜以你的农场命名：「以后我店里的时蔬，挂你的名。」',
    ],
    storyEn: [
      'Old Zhou doesn\'t look up from the wok: "We have suppliers. Leave a sample, kid."',
      'He tastes your bamboo shoot and raises a brow: "Decent. Bring it fresher and I\'ll pay fair."',
      'After close he pours you tea: "I hauled veg door to door once too. Your produce — I\'ll take it."',
      'He slaps down a new menu naming a dish after your farm: "My seasonal veg carries your name now."',
    ],
  },
  {
    id: 'xiang',
    icon: '🧋',
    nameZh: '阿香',
    nameEn: 'A-Xiang',
    jobZh: '奶茶原料供应商',
    jobEn: 'bubble-tea supply chain',
    prefs: ['strawberry', 'tea', 'peach', 'grape', 'taro'],
    greetZh: '哟，刚从果园回来？',
    greetEn: 'Hey, back from the orchards?',
    storyZh: [
      '阿香对着电话核果价，冲你摆摆手：「新供应商？先加个微信，我忙。」',
      '阿香试了你送的草莓果浆，转头给研发发消息：「这个果可以做新品。」她冲你眨眨眼：「稳定供货再说。」',
      '阿香拉你试喝：「南瓜牛乳卖爆了，全靠你的南瓜。咱们之间，不走中间价。」',
      '阿香把一份年度框架协议推过来：「签了它，你的果直接进我仓。发财了别忘我。」',
    ],
    storyEn: [
      'A-Xiang waves you off mid-call: "New supplier? Add my contact, I\'m swamped."',
      'She tests your berry puree and pings R&D: "Could be the new hit. Keep supply steady."',
      'She drags you to a tasting: "Pumpkin latte\'s a sellout — your pumpkins. No middleman games between us."',
      'She slides over a year-long contract: "Your fruit goes straight to my warehouse. Don\'t forget me when you\'re rich."',
    ],
  },
  {
    id: 'gui',
    icon: '🛒',
    nameZh: '桂姐',
    nameEn: 'Sister Gui',
    jobZh: '社区团购团长',
    jobEn: 'community group-buy leader',
    prefs: ['rice', 'corn', 'sweetpotato', 'radish', 'peanut'],
    greetZh: '小老板来坐，姐刚泡了茶。',
    greetEn: 'Sit, kid — just made tea.',
    storyZh: [
      '桂姐在团购群里刷屏，头也不抬：「主粮？回头我比比价，你先留个联系方式。」',
      '桂姐把你家的稻谷挂上群接龙，半小时接了三百单：「街坊说好吃。小子，供货要稳，群里嘴可挑。」',
      '桂姐给你留了一碗饺子：「我儿子说你家的玉米比姥姥家的甜。这姨没白疼你。」',
      '桂姐给你做了块「社区定点供应」的牌子：「以后团里主粮只认你。姨说话算话。」',
    ],
    storyEn: [
      'Sister Gui keeps her head down in her group-buy chat: "Staples? Leave a contact, I\'ll compare prices later."',
      'She lists your rice; three hundred orders in half an hour: "Folks love it. Keep supply steady — the group eats a lot."',
      'She saves you a bowl of dumplings: "My kid says your corn beats grandma\'s. Auntie\'s got your back."',
      'She hands you a "community spot supplier" plaque: "Think staples, think you. Auntie\'s word counts here."',
    ],
  },
]

const CHARS_B: CharDef[] = [
  {
    id: 'wu',
    icon: '🏨',
    nameZh: '吴经理',
    nameEn: 'Manager Wu',
    jobZh: '酒店采购经理',
    jobEn: 'hotel procurement manager',
    prefs: ['asparagus', 'tea', 'cherry', 'apple', 'chestnut'],
    greetZh: '给你十分钟，说说你的货。',
    greetEn: 'Ten minutes. Make your case.',
    storyZh: [
      '吴经理把样品单推回大理石桌面：「酒店有酒店的标准。资质、检测报告，一样不能少。」',
      '吴经理验完货点了头：「证照齐，货也干净。先供宴会礼盒，别给我掉链子。」',
      '年会上吴经理敬你一杯：「客人夸了茶礼盒。你这人，做事有分寸。」',
      '吴经理递来顶层花园的钥匙：「划给你用。种什么我收什么，价按最高档走。」',
    ],
    storyEn: [
      'Manager Wu slides the sample back: "Hotels have standards. Papers and reports, missing one won\'t do."',
      'Post-inspection he nods: "Clean goods. Start with banquet gift boxes — don\'t embarrass me."',
      'He toasts you at the year-end banquet: "Clients praise the tea boxes. You\'ve taste — and grit."',
      'He hands over the rooftop garden key: "Grow what you like. The hotel buys it all, top price."',
    ],
  },
  {
    id: 'tang',
    icon: '🍰',
    nameZh: '糖糖',
    nameEn: 'Tangtang',
    jobZh: '甜品工作室主理人',
    jobEn: 'dessert studio owner',
    prefs: ['strawberry', 'melon', 'peach', 'pumpkin', 'tangerine'],
    greetZh: '嘘，奶油正在关键步骤。',
    greetEn: 'Shh — cream\'s at the critical step.',
    storyZh: [
      '糖糖从裱花台后半转过身：「新农场？我对果子很挑的，别浪费我时间。」',
      '糖糖咬了一口草莓挞眼睛发亮：「这个酸度对了！每周一箱，橱窗会写你农场的名字。」',
      '糖糖给你留了第一块新品：「南瓜巴斯克，你的南瓜是主角。说真话，好不好吃。」',
      '糖糖把你的农场照片挂在甜品柜旁：「客人天天问产地故事。你算我品牌的一半。」',
    ],
    storyEn: [
      'Tangtang half-turns from her piping bag: "My berries are picky. Don\'t waste my time."',
      'One bite of tart and her eyes light up: "That acidity! A box weekly — your farm goes on the display card."',
      'She saves you the first slice: "Pumpkin basque, starring your pumpkin. Honest review, please."',
      'She hangs your farm photo by the case: "Customers ask the origin story daily. You\'re half my brand."',
    ],
  },
  {
    id: 'chen',
    icon: '🎥',
    nameZh: '老陈',
    nameEn: 'Old Chen',
    jobZh: '美食带货主播',
    jobEn: 'food livestreamer',
    prefs: ['tomato', 'chili', 'corn', 'persimmon', 'sweetpotato'],
    greetZh: '来得正好，帮我扶一下三脚架。',
    greetEn: 'Perfect timing — hold my tripod a sec.',
    storyZh: [
      '老陈对着镜头喊：「家人们，新来的农场主不懂规矩，咱下播再聊。」',
      '老陈直播试吃你的番茄，竖起大拇指：「有小时候的味！家人们给小老板点点关注。」当晚订单爆了一波。',
      '老陈拉你连麦：「你讲种植，我挂车，佣金对半分，谁也别坑谁。」',
      '老陈把「直播间指定源头农场」的牌子挂在你棚上：「家人们放心拍，这棚我亲自验过。」',
    ],
    storyEn: [
      'Old Chen waves you off-camera mid-stream: "Fam, rookie owner here — I\'ll chat after the stream."',
      'He tastes your tomato live: "Childhood flavor! Follow this owner, fam." Orders flood in overnight.',
      'He invites you on stream: "Your growing tips, my cart. We split, no funny business."',
      'He pins your farm as the stream\'s designated source: "Fam, buy easy — I inspected it myself."',
    ],
  },
]

export const CHARS: CharDef[] = [...CHARS_A, ...CHARS_B]

export const CHAR_MAP: Record<CharId, CharDef> = Object.fromEntries(
  CHARS.map((c) => [c.id, c]),
) as Record<CharId, CharDef>
