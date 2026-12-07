import type { CharId } from './chars'

export interface DialogEffect {
  /** 直接给钱（红包/定金/分成） */
  gold?: number
  /** 本季收货额度 +N */
  quota?: number
}

export interface DialogChoice {
  textZh: string
  textEn: string
  replyZh: string
  replyEn: string
  aff: number
  effect?: DialogEffect
}

export interface DialogScene {
  promptZh: string
  promptEn: string
  choices: DialogChoice[]
}

const ZHOU: DialogScene[] = [
  {
    promptZh:
      '老周把一盘退回来的白灼春笋拍在案板上：「客人说不是你这批的味。你尝尝，是我的火功问题，还是你的货问题？」',
    promptEn:
      'Old Zhou slams a returned plate of blanched shoots on the board: "Guest says it isn\'t your batch. Taste it — my fire, or your goods?"',
    choices: [
      {
        textZh: '认真尝完：是我的货老了，我的问题。',
        textEn: 'Taste it properly: my shoots were old. On me.',
        replyZh: '老周拿勺指点你：「认账，好。下批带更新鲜的，这桌算我的。」',
        replyEn: 'He points his ladle at you: "Owning it — good. Fresher next batch; this table\'s on me."',
        aff: 8,
        effect: { quota: 1 },
      },
      {
        textZh: '是你的火功，焯过头了。',
        textEn: 'Your fire. You blanched them to death.',
        replyZh: '老周脸一沉：「小子，甩锅？出去，想明白了再进来。」',
        replyEn: 'His face darkens: "Blaming me? Out. Come back when you\'ve thought it through."',
        aff: -2,
      },
      {
        textZh: '尝两筷子，挽起袖子自己炒一盘对比。',
        textEn: 'Taste twice, then roll up and cook a comparison plate.',
        replyZh: '老周看你炒完，摸摸下巴：「手艺生，舌头灵。行。」塞给你试菜钱。',
        replyEn: 'He watches you cook, strokes his chin: "Raw skills, sharp tongue. Fine." Presses tasting money on you.',
        aff: 5,
        effect: { gold: 8 },
      },
    ],
  },
  {
    promptZh: '打烊后老周独自在后厨喝闷酒，见你进来摆摆手：「今天三道菜被老板否了。坐，别谈生意。」',
    promptEn: 'After close Old Zhou drinks alone in the kitchen and waves you in: "Three dishes rejected today. Sit. No shop talk."',
    choices: [
      {
        textZh: '坐下给他斟茶，听他讲到半夜。',
        textEn: 'Sit, pour his tea, listen past midnight.',
        replyZh: '老周眼圈发红：「多少年没人听我唠这些。」走时给你包了半坛卤肉。',
        replyEn: 'His eyes redden: "Years since anyone listened." He wraps half a jar of braised meat for you.',
        aff: 8,
        effect: { gold: 6 },
      },
      {
        textZh: '劝他：菜被否说明该改菜单了。',
        textEn: 'Advise him: rejections mean the menu needs changing.',
        replyZh: '老周摆手：「去去去，轮不到小年轻教我。」',
        replyEn: 'He waves you off: "Go on. Since when do kids teach me?"',
        aff: 0,
      },
      {
        textZh: '假装没看见，悄悄退出去。',
        textEn: 'Pretend you saw nothing and slip out.',
        replyZh: '门口回头，老周把对着你的那只杯子也倒满了。你有点难受。',
        replyEn: 'At the door you glance back — he\'d poured your cup too. It stings a little.',
        aff: -2,
      },
    ],
  },
  {
    promptZh: '老周递来一张手写单子：「下个月宴席，我要早春的头茬鲜。敢不敢接？」',
    promptEn: 'Old Zhou hands over a handwritten list: "Banquet next month. I want first-pick spring freshness. Dare to take it?"',
    choices: [
      {
        textZh: '接单：少一根笋我自己砸招牌。',
        textEn: 'Take it: one missing shoot and I\'ll smash my own sign.',
        replyZh: '老周哈哈大笑：「有骨头！我喜欢。」又在单子上添了两个同行的名字。」',
        replyEn: 'He laughs loud: "Spine! I like it." Adds two peers\' names to the list for you.',
        aff: 8,
        effect: { quota: 2 },
      },
      {
        textZh: '犹豫：地太小，怕供不满。',
        textEn: 'Hesitate: my plots are small, I might not fill it.',
        replyZh: '老周收回单子：「那就再练两季。我不接也许。」',
        replyEn: 'He takes the list back: "Then train a few more seasons. I don\'t deal in maybes."',
        aff: 2,
      },
      {
        textZh: '先问价再决定接不接。',
        textEn: 'Ask the price before committing.',
        replyZh: '老周眯眼：「算盘打得响，情分就薄。这单给你报，下回别来。」',
        replyEn: 'He narrows his eyes: "All abacus, no feeling. I\'ll quote you this once."',
        aff: -1,
      },
    ],
  },
]

const XIANG: DialogScene[] = [
  {
    promptZh: '阿香发来语音：「坏了，仓里一批果浆酸了，周一新品发布泡汤。你有招吗？」',
    promptEn: 'A-Xiang sends a voice note: "Disaster — a batch of puree soured. Monday\'s launch is dead. Got a play?"',
    choices: [
      {
        textZh: '连夜帮她盘库存，调自己的草莓救急。',
        textEn: 'Audit her stock overnight and bail her out with your berries.',
        replyZh: '发布救回来了。阿香朋友圈发：「感谢某位老板连夜救场。」评论区都在问是谁。',
        replyEn: 'The launch is saved. Her post reads "thanks to a certain boss for the overnight rescue." Comments ask who.',
        aff: 8,
        effect: { quota: 1 },
      },
      {
        textZh: '安慰她：没事，发布延期吧。',
        textEn: 'Comfort her: it\'s fine, postpone the launch.',
        replyZh: '「延期？档期全订出去了！」她挂了电话自己救火去了。',
        replyEn: '"Postpone? The slots are all booked!" She hangs up to fight the fire alone.',
        aff: 2,
      },
      {
        textZh: '转给她两个备用供应商的联系方式。',
        textEn: 'Forward her two backup supplier contacts.',
        replyZh: '她回了个「收到」的表情包，之后再没下文。',
        replyEn: 'She replies with a "got it" sticker. Nothing after that.',
        aff: 0,
      },
    ],
  },
  {
    promptZh: '阿香邀你盲测新品，三杯果茶一字排开：「猜中哪杯用了你的茶底，我签年框。」',
    promptEn: 'A-Xiang lines up three cups for a blind test: "Pick the one with your tea base and I\'ll sign the yearly frame."',
    choices: [
      {
        textZh: '逐杯细品，指中间那杯：回甘是我的茶。',
        textEn: 'Sip each carefully, point at the middle: that aftertaste is mine.',
        replyZh: '她打响指：「鼻子灵！明天带公章来签。」当场塞了定金。',
        replyEn: 'She snaps her fingers: "Good nose! Bring the seal tomorrow." Hands over a deposit on the spot.',
        aff: 8,
        effect: { gold: 12 },
      },
      {
        textZh: '猜看起来最贵的那杯。',
        textEn: 'Guess the fanciest-looking cup.',
        replyZh: '「错，那杯是我的私藏。」她笑着给你续杯，「练练舌头。」',
        replyEn: '"Wrong — that one\'s my private stash." She refills your cup, laughing. "Train that tongue."',
        aff: 3,
      },
      {
        textZh: '承认尝不出，请她公布答案。',
        textEn: 'Admit you can\'t tell and ask for the answer.',
        replyZh: '「诚实，我喜欢。但年框等你舌头长进再说。」',
        replyEn: '"Honest — I like that. But the frame waits till your tongue grows up."',
        aff: 4,
      },
    ],
  },
  {
    promptZh: '阿香压低声音：「同行压价压得狠，想借你农场的名头打『源头直供』。借不借？」',
    promptEn: 'A-Xiang lowers her voice: "Rivals are undercutting hard. I want to borrow your farm\'s name for a \'source-direct\' push. Yes?"',
    choices: [
      {
        textZh: '借：我的牌子不大，但是真的。',
        textEn: 'Lend it: my name\'s small, but it\'s real.',
        replyZh: '活动卖爆，她的销量翻了一倍。她转来红包：「品牌费分成，别推。」',
        replyEn: 'The campaign sells out and her volume doubles. She transfers a red packet: "Brand-fee split. Don\'t refuse."',
        aff: 7,
        effect: { gold: 16 },
      },
      {
        textZh: '不借：农场的名字不进价格战。',
        textEn: 'Refuse: my farm\'s name stays out of price wars.',
        replyZh: '她愣了两秒：「有原则。行，我自己想别的办法。」',
        replyEn: 'She pauses two seconds: "Principled. Fine — I\'ll find another way."',
        aff: 3,
      },
      {
        textZh: '问：借名费给多少？',
        textEn: 'Ask: what\'s the lending fee?',
        replyZh: '「啧，老板算盘打得比我还精。」钱照付，但她不再主动找你聊闲天。',
        replyEn: '"Tsk, your abacus out-clicks mine." She pays — but stops chatting idly with you.',
        aff: -1,
        effect: { gold: 10 },
      },
    ],
  },
]

const GUI: DialogScene[] = [
  {
    promptZh: '桂姐转发一条群投诉：「有街坊说你供的米生虫，群里炸了。咋整？」',
    promptEn: 'Sister Gui forwards a group complaint: "A neighbor says your rice has weevils. The group\'s exploding. What\'s the play?"',
    choices: [
      {
        textZh: '立刻群里回应：那袋全退，今晚送新米，仓库随时开放查验。',
        textEn: 'Reply in-group at once: full refund, fresh rice tonight, warehouse open for inspection.',
        replyZh: '群里掌声刷屏。桂姐私聊：「危机处理成广告，小子你天生做生意。」',
        replyEn: 'Applause floods the group. Gui privately: "Turned a crisis into an ad. Born for business, kid."',
        aff: 8,
        effect: { quota: 1 },
      },
      {
        textZh: '私聊那位街坊赔钱，请他删消息。',
        textEn: 'DM the neighbor, pay him to delete the post.',
        replyZh: '街坊截图曝光：「还想封口？」群更炸了。桂姐帮你收拾到半夜。',
        replyEn: 'He screenshots it: "Trying to silence me?" The group boils over. Gui cleans up till midnight.',
        aff: -3,
      },
      {
        textZh: '群里解释：有虫说明没打药，属正常现象。',
        textEn: 'Explain in-group: weevils mean no pesticides, it\'s normal.',
        replyZh: '半信半疑。桂姐补一句：「话在理，但下回先做动作再讲道理。」',
        replyEn: 'Half believe it. Gui adds: "Fair words — but act first, explain second, next time."',
        aff: 3,
      },
    ],
  },
  {
    promptZh: '桂姐的儿子趴在店桌上写作业，她一边接龙一边炒菜，分身乏术。',
    promptEn: 'Sister Gui\'s kid does homework on the shop table while she juggles orders and the wok.',
    choices: [
      {
        textZh: '挽袖子帮她炒两个菜，顺便考孩子两道数学题。',
        textEn: 'Roll up and cook two dishes, quiz the kid on two math problems.',
        replyZh: '孩子嘴甜喊叔/姨，桂姐给你盛最大碗：「家常饭，别客气。」',
        replyEn: 'The kid calls you uncle/auntie sweetly; Gui heaps you the biggest bowl: "Family meal. Don\'t be polite."',
        aff: 8,
      },
      {
        textZh: '给三人各点一份外卖。',
        textEn: 'Order takeout for the three of them.',
        replyZh: '「费那钱！」嘴上嫌弃，手先把奶茶接了。',
        replyEn: '"Waste of money!" she scolds — while her hand takes the milk tea first.',
        aff: 4,
      },
      {
        textZh: '假装没看见她忙，只谈供货的事。',
        textEn: 'Ignore how busy she is and talk supply only.',
        replyZh: '桂姐手没停，声音冷了两度：「谈生意？排队去。」',
        replyEn: 'Her hands don\'t stop; her voice drops two degrees: "Business? Take a number."',
        aff: -2,
      },
    ],
  },
  {
    promptZh: '桂姐比划新想法：「团购直播，去你地里拍，我主持你出镜。敢不敢？」',
    promptEn: 'Sister Gui pitches: "Group-buy livestream at your farm. I host, you appear. Game?"',
    choices: [
      {
        textZh: '当场答应，当天就去帮她搬灯架。',
        textEn: 'Agree on the spot and haul her light stands the same day.',
        replyZh: '首播卖空一季库存。桂姐嗓子哑了：「下回咱俩对半分舞台。」',
        replyEn: 'The first stream sells out a season\'s stock. Gui, hoarse: "Next time we split the stage fifty-fifty."',
        aff: 8,
        effect: { quota: 2 },
      },
      {
        textZh: '答应，但要求先对三遍稿子。',
        textEn: 'Agree, but rehearse the script three times first.',
        replyZh: '「稳，好。就是别在镜头前僵成木头。」',
        replyEn: '"Steady — good. Just don\'t freeze like a log on camera."',
        aff: 5,
      },
      {
        textZh: '拒绝：种地的不上镜。',
        textEn: 'Refuse: farmers don\'t do cameras.',
        replyZh: '「怕啥！……行吧，等你想通。」她把策划案收进抽屉。',
        replyEn: '"Scared of what! ...Fine, when you\'re ready." She files the plan away.',
        aff: 2,
      },
    ],
  },
]

const WU: DialogScene[] = [
  {
    promptZh: '吴经理来电：「晚宴主宾对常规茶底过敏，今晚必须用你的茶，但检测报告还差一项。能不能通融？」',
    promptEn: 'Manager Wu calls: "The banquet\'s guest of honor is allergic to standard tea. Tonight must be yours — but a report item is missing. Bend it?"',
    choices: [
      {
        textZh: '不通融，驱车两小时补检，报告和货一起到。',
        textEn: 'No bending. Drive two hours for the test; report and goods arrive together.',
        replyZh: '吴经理盯着报告看了半天：「你这股轴劲，我最放心。」当晚把你加进优选名录。',
        replyEn: 'He studies the report, then: "That stubbornness is exactly why I trust you." Adds you to the preferred list that night.',
        aff: 9,
        effect: { quota: 1 },
      },
      {
        textZh: '通融一次，报告明天补。',
        textEn: 'Bend it once; the report tomorrow.',
        replyZh: '他把电话摔在桌上：「我这儿没有一次。」这批货原路退回，你凉了半个月。',
        replyEn: 'He slams the phone down: "There is no \'once\' here." The batch returns; you freeze for half a month.',
        aff: -4,
      },
      {
        textZh: '建议换另一位主宾不过敏的茶底。',
        textEn: 'Suggest swapping to a blend the other guests tolerate.',
        replyZh: '「稳妥，但主宾点名要你的茶。」他挂电话，没夸也没怪。',
        replyEn: '"Safe. But the guest named your tea." He hangs up — no praise, no blame.',
        aff: 3,
      },
    ],
  },
  {
    promptZh: '年底吴经理让你挑礼盒回礼，说是酒店规矩，供应商也要意思意思。',
    promptEn: 'At year-end Wu asks you to pick a return gift — hotel custom, suppliers gesture too.',
    choices: [
      {
        textZh: '挑最朴素的：我供货你付钱，关系最干净。',
        textEn: 'Pick the plainest: I supply, you pay — cleanest relationship.',
        replyZh: '他笑：「干净，好。」来年合同提前一个月签给你。',
        replyEn: 'He laughs: "Clean. Good." Next year\'s contract signs a month early.',
        aff: 7,
        effect: { quota: 1 },
      },
      {
        textZh: '挑最贵的，说维护关系要用重礼。',
        textEn: 'Pick the priciest — heavy gifts maintain relationships.',
        replyZh: '他原封不动退回：「酒店规矩，供应商不送礼。记住。」',
        replyEn: 'He returns it unopened: "Hotel rule: suppliers don\'t gift. Remember it."',
        aff: -2,
      },
      {
        textZh: '谢绝礼盒，改送两盒自家新茶。',
        textEn: 'Decline the box; send two tins of your new tea instead.',
        replyZh: '「新茶？……我尝尝。」三天后消息：过审，进春季菜单，预付定金。',
        replyEn: '"New tea? ...I\'ll taste it." Three days later: approved, on the spring menu, deposit paid.',
        aff: 6,
        effect: { gold: 10 },
      },
    ],
  },
  {
    promptZh: '吴经理考你：「对家供应商给我十个点回扣，想挤掉你。猜我怎么说的？」',
    promptEn: 'Wu tests you: "A rival offered me ten points to squeeze you out. Guess my answer?"',
    choices: [
      {
        textZh: '您说：挤他可以，我的货自己会说话。',
        textEn: 'You said: squeeze him if you like — my goods speak for themselves.',
        replyZh: '他挑眉：「知我。原话。」给你斟了杯茶，平辈论交。',
        replyEn: 'He raises a brow: "You know me. Verbatim." Pours your tea — peers now.',
        aff: 8,
      },
      {
        textZh: '您一定把他举报给董事会了。',
        textEn: 'You must have reported him to the board.',
        replyZh: '「我没那么清，也没那么脏。」他摇头，「小子，心思太歪。」',
        replyEn: '"I\'m not that clean, nor that dirty." He shakes his head. "Crooked mind, kid."',
        aff: -1,
      },
      {
        textZh: '不管您怎么说，我把货供好就行。',
        textEn: 'Whatever you said — my job is supplying well.',
        replyZh: '「平淡，但我记下了。」他点点头，没再多说。',
        replyEn: '"Plain. But I\'ll remember it." He nods and says no more.',
        aff: 5,
      },
    ],
  },
]

const TANG: DialogScene[] = [
  {
    promptZh: '糖糖熬夜试新品失败，奶油塌在桌上：「你说，我是不是天赋到头了？」',
    promptEn: 'Tangtang, up all night on a failed new product, cream collapsed on the table: "Am I at the ceiling of my talent?"',
    choices: [
      {
        textZh: '不答，先帮她收拾厨房，再递上自己的南瓜泥。',
        textEn: 'Say nothing; clean her kitchen first, then hand over your pumpkin puree.',
        replyZh: '她试了一口眼睛发亮：「这个甜度对了！」新品成了，首日分成塞给你。',
        replyEn: 'One taste and her eyes light up: "That sweetness — yes!" The product lands; day-one split goes to you.',
        aff: 8,
        effect: { gold: 7 },
      },
      {
        textZh: '安慰：你很棒，只是今天没灵感。',
        textEn: 'Comfort her: you\'re great, just no inspiration today.',
        replyZh: '「空口安慰。」她埋头回烤箱，背影对着你。',
        replyEn: '"Empty comfort." She ducks back to the oven, back turned.',
        aff: 2,
      },
      {
        textZh: '认真分析：配比、温度曲线三个问题。',
        textEn: 'Analyze seriously: ratio, temperature curve — three issues.',
        replyZh: '她听完试了两遍，成了。「理性怪最可靠。」她给你比了个大拇指。',
        replyEn: 'She retries twice and nails it. "Rational nerds are the most reliable." Thumbs up.',
        aff: 6,
      },
    ],
  },
  {
    promptZh: '糖糖的橱窗被客人质疑：「农场故事」是营销编的。她攥着抹布发抖。',
    promptEn: 'A customer claims her "farm story" is marketing fiction. She grips her rag, shaking.',
    choices: [
      {
        textZh: '当天拉她去你农场，让客人亲眼摘一颗果。',
        textEn: 'Haul her to your farm that day; let the customer pick a fruit themselves.',
        replyZh: '客人红着脸成了常客。糖糖把那天照片挂上店墙：「证据，上墙。」',
        replyEn: 'The customer blushes and becomes a regular. Tangtang hangs that day\'s photo: "Evidence. On the wall."',
        aff: 8,
        effect: { quota: 1 },
      },
      {
        textZh: '写千字溯源说明发群里。',
        textEn: 'Write a thousand-word origin note for the group chat.',
        replyZh: '说明沉了底。她叹气：「文字输给一眼。」',
        replyEn: 'The note sinks unread. She sighs: "Words lose to one glance."',
        aff: 3,
      },
      {
        textZh: '劝她：别理他，生意照做。',
        textEn: 'Advise: ignore him, business as usual.',
        replyZh: '「我做不到。故事是我半条命。」她擦橱窗擦到半夜。',
        replyEn: '"I can\'t. The story is half my life." She scrubs the case till midnight.',
        aff: 0,
      },
    ],
  },
  {
    promptZh: '糖糖害羞地递来联名新品的盒子：「署名有你。但……我想改一下配方比例，行吗？」',
    promptEn: 'Tangtang shyly hands over the co-branded box: "Your name\'s on it. But... I want to tweak the ratio. Okay?"',
    choices: [
      {
        textZh: '你的厨房你说了算，我只管供好果。',
        textEn: 'Your kitchen, your call. I just grow good fruit.',
        replyZh: '她笑着封箱。发售日排队拐角，她把招牌第一笔留给你写。',
        replyEn: 'She seals the box grinning. Launch-day queue rounds the corner; she saves the sign\'s first stroke for you.',
        aff: 8,
        effect: { quota: 2 },
      },
      {
        textZh: '比例别动，那是我果子的脸面。',
        textEn: 'Don\'t touch the ratio — that\'s my fruit\'s face.',
        replyZh: '「……行吧，脸面重要。」嘴撅着，手老实按原比例做。',
        replyEn: '"...Fine, face matters." Pouty mouth, honest hands — original ratio it is.',
        aff: 4,
      },
      {
        textZh: '改可以，分成加一成。',
        textEn: 'You may change it — for one more point of split.',
        replyZh: '「老板真会算！」她笑骂，还是签了字，预付了一笔。',
        replyEn: '"You count too fine, boss!" she laughs-scolds — and signs, prepaying a slice.',
        aff: 2,
        effect: { gold: 9 },
      },
    ],
  },
]

const CHEN: DialogScene[] = [
  {
    promptZh: '老陈直播被黑粉带节奏：「源头农场是剧本，老板是演员！」评论区炸了。',
    promptEn: 'Trolls hijack Old Chen\'s stream: "The source farm is a script, the owner an actor!" Comments explode.',
    choices: [
      {
        textZh: '当场视频连线，开摄像头带全网巡棚。',
        textEn: 'Video-call in live and walk the whole internet through your sheds.',
        replyZh: '黑粉被实景噎住。老陈置顶切片：「我家农场，敢晒太阳。」当晚涨粉一万。',
        replyEn: 'Trolls choke on real scenery. Chen pins the clip: "My farm dares the sun." +10k followers overnight.',
        aff: 9,
        effect: { quota: 1 },
      },
      {
        textZh: '私聊老陈删评论冷处理。',
        textEn: 'DM Chen to delete comments and cool it down.',
        replyZh: '「删？删就是认！」他直播怼了回去，但下播嫌你没骨气。',
        replyEn: '"Delete? Deleting admits it!" He fights back on stream — but off-stream calls you spineless.',
        aff: 1,
      },
      {
        textZh: '不回应，让子弹飞一会儿。',
        textEn: 'Don\'t respond; let the bullets fly a while.',
        replyZh: '谣言发酵三天。老陈自己收拾完，发消息：「下回别憋着，哥在。」',
        replyEn: 'The rumor ferments three days. Chen cleans up alone, then texts: "Next time don\'t stew. I\'m here."',
        aff: -2,
      },
    ],
  },
  {
    promptZh: '老陈邀你连麦，脚本里有一句词：「说『这是我从小吃到大的好货』。」',
    promptEn: 'Chen invites you on-stream; the script has a line: "Say \'this is the good stuff I grew up eating.\'"',
    choices: [
      {
        textZh: '当场改词：这是我今年种得最老实的货。',
        textEn: 'Rewrite it live: this is the most honest crop I grew this year.',
        replyZh: '弹幕刷「真实」。老陈镜头外竖大拇指：「改得好，这句归你。」',
        replyEn: 'Chat spams "REAL". Chen thumbs-up off-camera: "Good edit — that line\'s yours now."',
        aff: 8,
      },
      {
        textZh: '照稿念，感情饱满。',
        textEn: 'Read it as written, full feeling.',
        replyZh: '销量不错，但老陈下播叹气：「兄弟，词得是自己的。」',
        replyEn: 'Sales are fine, but Chen sighs off-stream: "Bro, the words should be yours."',
        aff: 3,
      },
      {
        textZh: '拒绝念稿，只聊种植技术。',
        textEn: 'Refuse the script; talk growing technique only.',
        replyZh: '数据平淡，但老粉说学到了。老陈：「慢热，但扎实。」',
        replyEn: 'Flat numbers, but core fans say they learned. Chen: "Slow burn, solid."',
        aff: 5,
      },
    ],
  },
  {
    promptZh: '老陈压低声音：「有机构想签你独家，钱不少。但他们合同有坑。去不去？」',
    promptEn: 'Chen lowers his voice: "An agency wants you exclusive. Good money — but their contract\'s trapped. Going?"',
    choices: [
      {
        textZh: '不去。我的货进你的直播间，就够了。',
        textEn: 'Not going. My goods on your stream is enough.',
        replyZh: '他拍桌：「认人，识货！这情哥记下了。」当晚给你加了独享黄金位。',
        replyEn: 'He slaps the table: "Knows people, knows goods! I owe you one." Adds you to the solo golden slot that night.',
        aff: 8,
        effect: { quota: 2 },
      },
      {
        textZh: '先看看合同，坑不坑我自己看。',
        textEn: 'Let me read the contract first; I\'ll spot traps myself.',
        replyZh: '「稳。我让法务兄弟帮你过一遍。」他当场拉了个群。',
        replyEn: '"Steady. I\'ll have my legal bro run it over." He makes a group chat on the spot.',
        aff: 5,
      },
      {
        textZh: '钱给够就去，谁跟钱有仇。',
        textEn: 'If the money\'s right, why not. Who hates money?',
        replyZh: '他沉默两秒：「……行，祝你发财。」那个月直播排期，你没再出现。签约费倒是到账了。',
        replyEn: 'Two seconds of silence: "...Fine. Get rich, then." You vanish from that month\'s schedule — though the signing fee lands.',
        aff: -3,
        effect: { gold: 24 },
      },
    ],
  },
]

export const DIALOGS: Record<CharId, DialogScene[]> = {
  zhou: ZHOU,
  xiang: XIANG,
  gui: GUI,
  wu: WU,
  tang: TANG,
  chen: CHEN,
}
