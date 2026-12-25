import type { Gift, SiteSettings } from './types';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const SUPABASE_URL = rawUrl;
export const SUPABASE_ANON_KEY = rawKey;

export const IS_SUPABASE_CONFIGURED = Boolean(
  rawUrl &&
    rawKey &&
    !rawUrl.includes('your-project-ref') &&
    !rawKey.includes('your-anon-public-key'),
);

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: "Leighton's Christmas Tree",
  site_name_zh: 'Leighton',
  theme: 'A Christmas Tree for Everyone',
  tagline: 'Leave a little light, share a little love.',
  greeting: '在这个特别的冬夜，\n留下一份属于我们的圣诞回忆吧。',
  intro_enabled: true,
  music_url: '',
  access_password_enabled: false,
};

/** 首次初始化数据库 / 本地预览时使用的礼物盒默认内容（管理员可在后台修改） */
export const DEFAULT_GIFTS: Gift[] = [
  {
    id: 'gift-winter-letter',
    title: '第一份礼物 · 冬夜来信',
    description: '给每一个在冬夜停下脚步的你',
    content_type: 'letter',
    content:
      '亲爱的朋友：\n\n谢谢你来到这棵圣诞树前。\n\n也许我们很久没见，也许我们素未谋面，但当你把一枚挂饰挂上树枝、把一句祝福留在这里的时候，这个冬夜就多了一点光。\n\n愿你今年所有的努力都有回响，所有的心愿都被温柔接住。\n\n圣诞快乐。\n\n—— Leighton',
    image_url: null,
    link_url: null,
    unlock_at: null,
    is_active: true,
    sort_order: 1,
    created_at: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'gift-winter-poem',
    title: '第二份礼物 · 一首小诗',
    description: '雪落在松针上，也落在我们的肩上',
    content_type: 'letter',
    content:
      '《给冬夜》\n\n雪落在松针上，\n灯亮在归途旁。\n你把祝福轻轻挂上，\n整棵树便有了光。\n\n愿你被世界温柔以待，\n愿你想念的人恰好在身旁。',
    image_url: null,
    link_url: null,
    unlock_at: null,
    is_active: true,
    sort_order: 2,
    created_at: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'gift-christmas-eve',
    title: '第三份礼物 · 平安夜的惊喜',
    description: '这份礼物会在平安夜零点悄悄解锁',
    content_type: 'text',
    content:
      '平安夜的钟声敲响时，记得抬头看看星星。\n\n谢谢你一直记得这棵树。愿新的一年，你眼里有光，心中有爱，脚下有路。',
    image_url: null,
    link_url: null,
    unlock_at: '2026-12-25T00:00:00+08:00',
    is_active: true,
    sort_order: 3,
    created_at: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'gift-future-you',
    title: '第四份礼物 · 给未来的你',
    description: '等下一个冬天再打开也可以',
    content_type: 'letter',
    content:
      '写给未来的你：\n\n如果此刻你正站在一年后的冬天，请替我抱抱现在的自己。\n\n这棵树会一直在这里，替你收藏那些曾认真许下的愿望。愿你归来时，仍觉得人间值得。',
    image_url: null,
    link_url: null,
    unlock_at: null,
    is_active: true,
    sort_order: 4,
    created_at: '2026-12-01T00:00:00.000Z',
  },
];

export const ORNAMENT_CATALOG: {
  type: Exclude<import('./types').OrnamentType, 'secret'>;
  label: string;
  hint: string;
}[] = [
  { type: 'star', label: '金色星星', hint: '把愿望挂在最高的地方' },
  { type: 'bell', label: '红色铃铛', hint: '摇响一整个冬天的好消息' },
  { type: 'gingerbread', label: '姜饼人', hint: '刚出炉的甜香与勇气' },
  { type: 'stocking', label: '圣诞袜', hint: '装得下所有小小的心愿' },
  { type: 'snowman', label: '雪人', hint: '带着围巾的冬日朋友' },
  { type: 'bear', label: '小熊', hint: '毛茸茸地守护你的秘密' },
  { type: 'reindeer', label: '麋鹿', hint: '替圣诞老人记住你的名字' },
  { type: 'gift', label: '礼物盒', hint: '把惊喜系上金色蝴蝶结' },
  { type: 'crystal', label: '水晶球', hint: '里面下着一场不会停的雪' },
  { type: 'candy', label: '圣诞糖果', hint: '甜是冬天最合法的任性' },
  { type: 'photo', label: '拍立得照片', hint: '上传一张照片，挂在树枝上' },
  { type: 'drawing', label: '亲手画挂饰', hint: '拿起画笔，画一个独一无二' },
];

export const MAX_SLOTS = 64;
