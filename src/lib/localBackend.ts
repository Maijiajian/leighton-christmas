import { DEFAULT_GIFTS, DEFAULT_SETTINGS } from './config';
import { MAX_SLOT_INDEX } from './slots';
import {
  AppError,
  SlotTakenError,
  type AdminOverview,
  type AdminUser,
  type CreateOrnamentInput,
  type DrawingRecord,
  type Gift,
  type GiftInput,
  type Ornament,
  type PhotoRecord,
  type PrivateLetter,
  type PublicStats,
  type SendLetterInput,
  type SiteBackend,
  type SiteSettings,
  type UploadResult,
  type VisitDay,
} from './types';
import { blobToDataUrl, createId, normalizeLookupCode } from './utils';

/**
 * 本地预览模式：
 * 当没有配置 Supabase 环境变量时启用，所有数据真实保存在当前浏览器的 localStorage 中。
 * 它用于在没有云端账号的情况下完整体验所有交互；正式上线请配置 Supabase。
 */

const STORE_KEY = 'leighton_christmas_local_v1';
const ADMIN_SESSION_KEY = 'leighton_admin_session_local';
export const LOCAL_ADMIN_EMAIL = 'admin@local.test';
export const LOCAL_ADMIN_PASSWORD = 'christmas2026';

interface LocalOrnament extends Ornament {
  hidden: boolean;
  media_path: string | null;
}

interface LocalLetter extends PrivateLetter {
  lookup_code: string;
}

interface LocalVisitRow {
  id: string;
  visitor_id: string;
  path: string;
  referrer: string | null;
  created_at: string;
}

interface LocalDB {
  settings: SiteSettings;
  ornaments: LocalOrnament[];
  letters: LocalLetter[];
  photos: PhotoRecord[];
  drawings: DrawingRecord[];
  gifts: Gift[];
  visits: LocalVisitRow[];
  site_password: string | null;
}

function createEmptyDB(): LocalDB {
  return {
    settings: { ...DEFAULT_SETTINGS },
    ornaments: [],
    letters: [],
    photos: [],
    drawings: [],
    gifts: DEFAULT_GIFTS.map((g) => ({ ...g })),
    visits: [],
    site_password: null,
  };
}

function loadDB(): LocalDB {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return createEmptyDB();
    const parsed = JSON.parse(raw) as Partial<LocalDB>;
    const base = createEmptyDB();
    return {
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        access_password_enabled: Boolean(parsed.site_password),
      },
      ornaments: Array.isArray(parsed.ornaments) ? parsed.ornaments : [],
      letters: Array.isArray(parsed.letters)
        ? (parsed.letters as Partial<LocalLetter>[]).map(normalizeLocalLetter)
        : [],
      photos: Array.isArray(parsed.photos) ? parsed.photos : [],
      drawings: Array.isArray(parsed.drawings) ? parsed.drawings : [],
      gifts: Array.isArray(parsed.gifts) && parsed.gifts.length > 0 ? parsed.gifts : base.gifts,
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      site_password: parsed.site_password ?? null,
    };
  } catch {
    return createEmptyDB();
  }
}

function saveDB(db: LocalDB): void {
  try {
    db.settings.access_password_enabled = Boolean(db.site_password);
    if (db.visits.length > 5000) db.visits = db.visits.slice(-5000);
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    throw new AppError(
      '本地预览的浏览器存储空间已满。请清理本站点数据，或配置 Supabase 环境变量使用云端存储。',
    );
  }
}

function nowISO(): string {
  return new Date().toISOString();
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function validateNickname(v: string): string {
  const trimmed = v.trim();
  if (trimmed.length < 1 || trimmed.length > 24) throw new AppError('昵称需要 1~24 个字。');
  return trimmed;
}

function generateLookupCode(): string {
  const alphabet = '0123456789ABCDEF';
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < bytes.length; i += 1) code += alphabet[bytes[i] % 16];
  return code;
}

/** 旧版本地信件没有查询码：由 id 派生一个稳定的 12 位码，便于升级后仍能凭码查询 */
function legacyLookupCode(id: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < id.length; i += 1) {
    const c = id.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x01000193);
  }
  const a = (h1 >>> 0).toString(16).padStart(8, '0');
  const b = (h2 >>> 0).toString(16).padStart(8, '0');
  return (a + b).slice(0, 12).toUpperCase();
}

function normalizeLocalLetter(letter: Partial<LocalLetter>): LocalLetter {
  const id = typeof letter.id === 'string' ? letter.id : createId();
  const reply = typeof letter.reply === 'string' && letter.reply.trim() ? letter.reply : null;
  return {
    id,
    nickname: letter.nickname ?? '匿名的朋友',
    contact: letter.contact ?? null,
    title: letter.title ?? '',
    content: letter.content ?? '',
    image_path: letter.image_path ?? null,
    image_url: letter.image_url,
    visibility: letter.visibility === 'anonymous' ? 'anonymous' : 'private',
    is_read: Boolean(letter.is_read),
    reply,
    replied_at: reply ? letter.replied_at ?? null : null,
    created_at: letter.created_at ?? nowISO(),
    lookup_code: letter.lookup_code || legacyLookupCode(id),
  };
}

function ensureSlotFree(db: LocalDB, slot: number, exceptId?: string): void {
  if (!Number.isInteger(slot) || slot < 0 || slot > MAX_SLOT_INDEX) {
    throw new AppError('无效的挂饰位置。');
  }
  const taken = db.ornaments.find((o) => o.slot === slot && !o.hidden && o.id !== exceptId);
  if (taken) throw new SlotTakenError();
}

function computePublicStats(db: LocalDB): PublicStats {
  const visibleOrnaments = db.ornaments.filter((o) => !o.hidden);
  const publicOrnaments = visibleOrnaments.filter((o) => o.visibility === 'public');
  const publicOrnamentIds = new Set(publicOrnaments.map((o) => o.id));
  const photos = db.photos.filter(
    (p) => !p.hidden && (!p.ornament_id || publicOrnamentIds.has(p.ornament_id)),
  );
  const drawings = db.drawings.filter(
    (d) => !d.hidden && (!d.ornament_id || publicOrnamentIds.has(d.ornament_id)),
  );
  return {
    // 每一枚挂在树上的挂饰（包括私密心愿的金色秘密挂饰）都会点亮一盏灯
    lights: visibleOrnaments.length,
    ornaments: publicOrnaments.length,
    photos: photos.length,
    drawings: drawings.length,
    visits: db.visits.length,
    unique_visitors: new Set(db.visits.map((v) => v.visitor_id)).size,
  };
}

export function createLocalBackend(): SiteBackend {
  const listeners = new Set<(event: string) => void>();

  function notify(event: string): void {
    listeners.forEach((fn) => {
      try {
        fn(event);
      } catch {
        /* ignore listener errors */
      }
    });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === STORE_KEY || e.key === ADMIN_SESSION_KEY) notify('sync');
    });
  }

  function requireAdmin(): AdminUser {
    const email = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!email) throw new AppError('请先登录管理员账号。');
    return { email };
  }

  const backend: SiteBackend = {
    mode: 'local',

    async getSettings() {
      const db = loadDB();
      return { ...db.settings, access_password_enabled: Boolean(db.site_password) };
    },

    async updateSettings(patch) {
      const db = loadDB();
      const next: SiteSettings = { ...db.settings, ...patch };
      if (patch.access_password_enabled === false) {
        db.site_password = null;
      }
      next.access_password_enabled = Boolean(db.site_password);
      // 网页内容尺寸保护
      next.site_name = next.site_name.slice(0, 60) || DEFAULT_SETTINGS.site_name;
      next.site_name_zh = next.site_name_zh.slice(0, 30) || DEFAULT_SETTINGS.site_name_zh;
      next.theme = next.theme.slice(0, 80);
      next.tagline = next.tagline.slice(0, 140);
      next.greeting = next.greeting.slice(0, 220);
      next.music_url = next.music_url.trim().slice(0, 500);
      db.settings = next;
      saveDB(db);
      notify('settings');
      return { ...next, access_password_enabled: Boolean(db.site_password) };
    },

    async verifySitePassword(password) {
      const db = loadDB();
      if (!db.site_password) return true;
      return password === db.site_password;
    },

    async setSitePassword(password) {
      const db = loadDB();
      if (!password) {
        db.site_password = null;
      } else {
        if (password.length < 4) throw new AppError('访问密码至少需要 4 位。');
        db.site_password = password;
      }
      saveDB(db);
      notify('settings');
    },

    async getPublicStats() {
      return computePublicStats(loadDB());
    },

    async getPublicOrnaments() {
      const db = loadDB();
      return db.ornaments
        .filter((o) => !o.hidden)
        .sort((a, b) => a.slot - b.slot)
        .map((o) => {
          if (o.visibility === 'private') {
            return {
              id: o.id,
              type: 'secret' as const,
              nickname: null,
              blessing: null,
              visibility: 'private' as const,
              slot: o.slot,
              photo_url: null,
              drawing_url: null,
              created_at: o.created_at,
            };
          }
          return {
            id: o.id,
            type: o.type,
            nickname: o.nickname,
            blessing: o.blessing,
            visibility: o.visibility,
            slot: o.slot,
            photo_url: o.photo_url,
            drawing_url: o.drawing_url,
            created_at: o.created_at,
          };
        });
    },

    async createOrnament(input: CreateOrnamentInput) {
      const db = loadDB();
      const nickname = validateNickname(input.nickname);
      const blessing = input.blessing.trim().slice(0, 120);
      if (blessing.length < 1) throw new AppError('请写下一句圣诞祝福。');
      ensureSlotFree(db, input.slot);
      const id = createId();
      const createdAt = nowISO();
      const ornament: LocalOrnament = {
        id,
        type: input.type,
        nickname,
        blessing,
        visibility: input.visibility,
        slot: input.slot,
        photo_url: input.photo_url ?? null,
        drawing_url: input.drawing_url ?? null,
        media_path: input.media_path ?? null,
        hidden: false,
        created_at: createdAt,
      };
      db.ornaments.push(ornament);
      if (input.media_kind === 'photo' && input.photo_url) {
        db.photos.unshift({
          id: createId(),
          nickname,
          caption: blessing,
          image_url: input.photo_url,
          storage_path: input.media_path ?? input.photo_url,
          ornament_id: id,
          hidden: false,
          created_at: createdAt,
        });
      }
      if (input.media_kind === 'drawing' && input.drawing_url) {
        db.drawings.unshift({
          id: createId(),
          nickname,
          title: blessing || '手绘挂饰',
          image_url: input.drawing_url,
          storage_path: input.media_path ?? input.drawing_url,
          ornament_id: id,
          hidden: false,
          created_at: createdAt,
        });
      }
      // 公开留言墙已关闭：挂饰祝福只随挂饰展示，不再写入任何公开留言列表
      saveDB(db);
      notify('ornaments');
      notify('stats');
      return { id };
    },

    async uploadPublicImage(blob, folder, ext): Promise<UploadResult> {
      const url = await blobToDataUrl(blob);
      return { url, path: `local/${folder}/${createId()}.${ext}` };
    },

    async uploadPrivateImage(blob) {
      // 本地模式没有私有存储，直接把图片数据保存在私信记录里（仅本机可读）
      const dataUrl = await blobToDataUrl(blob);
      return { path: dataUrl };
    },

    async getPrivateImageUrl(path) {
      if (!path) return null;
      return path.startsWith('data:') ? path : null;
    },

    async sendLetter(input: SendLetterInput) {
      const db = loadDB();
      const nickname = validateNickname(input.nickname);
      const title = input.title.trim();
      const content = input.content.trim();
      if (title.length < 1 || title.length > 80) throw new AppError('信件标题需要 1~80 个字。');
      if ((input.visibility as string) === 'public') {
        throw new AppError('公开留言已关闭，请选择「仅植树人可见」或「匿名私信」。');
      }
      if (content.length < 1 || content.length > 1200) {
        throw new AppError('信件正文需要 1~1200 个字。');
      }
      const id = createId();
      const lookupCode = generateLookupCode();
      const anonymous = input.visibility === 'anonymous';
      db.letters.unshift({
        id,
        nickname: anonymous ? '匿名的朋友' : nickname,
        contact: anonymous ? null : input.contact.trim().slice(0, 120) || null,
        title,
        content,
        image_path: input.image_ref ?? null,
        image_url: input.image_ref ?? undefined,
        visibility: input.visibility,
        is_read: false,
        reply: null,
        replied_at: null,
        created_at: nowISO(),
        lookup_code: lookupCode,
      });
      saveDB(db);
      notify('letters');
      return { id, lookup_code: lookupCode };
    },

    async getLetterReply(code) {
      const normalized = normalizeLookupCode(code);
      if (normalized.length < 8) return null;
      const db = loadDB();
      const letter = db.letters.find((l) => normalizeLookupCode(l.lookup_code) === normalized);
      if (!letter) return null;
      return {
        title: letter.title,
        content: letter.content,
        created_at: letter.created_at,
        reply: letter.reply,
        replied_at: letter.replied_at,
      };
    },

    async recordVisit(visitorId, path = '/') {
      const db = loadDB();
      db.visits.push({
        id: createId(),
        visitor_id: visitorId,
        path: path.slice(0, 200),
        referrer: (typeof document !== 'undefined' ? document.referrer : '')?.slice(0, 300) || null,
        created_at: nowISO(),
      });
      saveDB(db);
      notify('visits');
    },

    async listPublicGifts() {
      const db = loadDB();
      const now = Date.now();
      return db.gifts
        .filter((g) => g.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
        .map((g) => {
          const unlocked = !g.unlock_at || new Date(g.unlock_at).getTime() <= now;
          return {
            ...g,
            is_unlocked: unlocked,
            content: unlocked ? g.content : '',
            image_url: unlocked ? g.image_url : null,
            link_url: unlocked ? g.link_url : null,
          };
        });
    },

    // ---------- 管理员 ----------
    async adminLogin(email, password) {
      const normalized = email.trim().toLowerCase();
      if (normalized === LOCAL_ADMIN_EMAIL && password === LOCAL_ADMIN_PASSWORD) {
        localStorage.setItem(ADMIN_SESSION_KEY, LOCAL_ADMIN_EMAIL);
        notify('admin');
        return { email: LOCAL_ADMIN_EMAIL };
      }
      throw new AppError('账号或密码不正确。本地预览账号：admin@local.test / christmas2026');
    },

    async adminLogout() {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      notify('admin');
    },

    async getAdminUser() {
      const email = localStorage.getItem(ADMIN_SESSION_KEY);
      return email ? { email } : null;
    },

    async getAdminOverview(): Promise<AdminOverview> {
      const db = loadDB();
      const stats = computePublicStats(db);
      const days: VisitDay[] = [];
      const dayKeys: string[] = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        dayKeys.push(toDateKey(d));
        days.push({ date: toDateKey(d), label: `${d.getMonth() + 1}/${d.getDate()}`, count: 0 });
      }
      db.visits.forEach((v) => {
        const key = toDateKey(new Date(v.created_at));
        const idx = dayKeys.indexOf(key);
        if (idx >= 0) days[idx].count += 1;
      });
      const recent = [...db.visits]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 8)
        .map((v) => ({ path: v.path, created_at: v.created_at }));
      return {
        stats,
        unreadLetters: db.letters.filter((l) => !l.is_read).length,
        totalLetters: db.letters.length,
        totalOrnaments: db.ornaments.length,
        hiddenOrnaments: db.ornaments.filter((o) => o.hidden).length,
        totalPhotos: db.photos.length,
        totalDrawings: db.drawings.length,
        totalGifts: db.gifts.length,
        visits: {
          total: db.visits.length,
          unique: stats.unique_visitors,
          days,
          recent,
        },
      };
    },

    async listPrivateLetters() {
      requireAdmin();
      const db = loadDB();
      return [...db.letters]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((l) => ({
          ...l,
          image_url: l.image_path?.startsWith('data:') ? l.image_path : undefined,
        }));
    },

    async updatePrivateLetter(id, patch) {
      requireAdmin();
      const db = loadDB();
      const letter = db.letters.find((l) => l.id === id);
      if (!letter) throw new AppError('私信不存在。');
      if (patch.is_read !== undefined) letter.is_read = patch.is_read;
      if (patch.reply !== undefined) {
        const reply = patch.reply === null ? '' : patch.reply.trim();
        if (Array.from(reply).length > 800) throw new AppError('回信最多 800 个字，请精简一下。');
        if (reply) {
          letter.reply = reply;
          letter.replied_at = nowISO();
          letter.is_read = true;
        } else {
          letter.reply = null;
          letter.replied_at = null;
        }
      }
      saveDB(db);
      notify('letters');
    },

    async deletePrivateLetter(id) {
      requireAdmin();
      const db = loadDB();
      db.letters = db.letters.filter((l) => l.id !== id);
      saveDB(db);
      notify('letters');
    },

    async listAllOrnaments() {
      requireAdmin();
      const db = loadDB();
      return [...db.ornaments].sort((a, b) => a.slot - b.slot);
    },

    async updateOrnament(id, patch) {
      requireAdmin();
      const db = loadDB();
      const ornament = db.ornaments.find((o) => o.id === id);
      if (!ornament) throw new AppError('挂饰不存在。');
      if (patch.slot !== undefined && patch.slot !== ornament.slot) {
        ensureSlotFree(db, patch.slot, id);
        ornament.slot = patch.slot;
      }
      if (patch.hidden !== undefined) {
        if (patch.hidden === false) {
          ensureSlotFree(db, ornament.slot, id);
        }
        ornament.hidden = patch.hidden;
        db.photos.forEach((p) => {
          if (p.ornament_id === id) p.hidden = patch.hidden as boolean;
        });
        db.drawings.forEach((d) => {
          if (d.ornament_id === id) d.hidden = patch.hidden as boolean;
        });
      }
      saveDB(db);
      notify('ornaments');
    },

    async deleteOrnament(id) {
      requireAdmin();
      const db = loadDB();
      db.ornaments = db.ornaments.filter((o) => o.id !== id);
      db.photos = db.photos.filter((p) => p.ornament_id !== id);
      db.drawings = db.drawings.filter((d) => d.ornament_id !== id);
      saveDB(db);
      notify('ornaments');
    },

    async listAdminPhotos() {
      requireAdmin();
      const db = loadDB();
      return [...db.photos].sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async updatePhoto(id, patch) {
      requireAdmin();
      const db = loadDB();
      const photo = db.photos.find((p) => p.id === id);
      if (!photo) throw new AppError('照片不存在。');
      if (photo.ornament_id) {
        const ornament = db.ornaments.find((o) => o.id === photo.ornament_id);
        if (ornament) {
          if (!patch.hidden) ensureSlotFree(db, ornament.slot, ornament.id);
          ornament.hidden = patch.hidden;
        }
      }
      photo.hidden = patch.hidden;
      saveDB(db);
      notify('ornaments');
    },

    async deletePhoto(id) {
      requireAdmin();
      const db = loadDB();
      const photo = db.photos.find((p) => p.id === id);
      if (!photo) return;
      if (photo.ornament_id) {
        const oid = photo.ornament_id;
        db.ornaments = db.ornaments.filter((o) => o.id !== oid);
        db.drawings = db.drawings.filter((d) => d.ornament_id !== oid);
      }
      db.photos = db.photos.filter((p) => p.id !== id);
      saveDB(db);
      notify('ornaments');
    },

    async listAdminDrawings() {
      requireAdmin();
      const db = loadDB();
      return [...db.drawings].sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async updateDrawing(id, patch) {
      requireAdmin();
      const db = loadDB();
      const drawing = db.drawings.find((d) => d.id === id);
      if (!drawing) throw new AppError('手绘作品不存在。');
      if (drawing.ornament_id) {
        const ornament = db.ornaments.find((o) => o.id === drawing.ornament_id);
        if (ornament) {
          if (!patch.hidden) ensureSlotFree(db, ornament.slot, ornament.id);
          ornament.hidden = patch.hidden;
        }
      }
      drawing.hidden = patch.hidden;
      saveDB(db);
      notify('ornaments');
    },

    async deleteDrawing(id) {
      requireAdmin();
      const db = loadDB();
      const drawing = db.drawings.find((d) => d.id === id);
      if (!drawing) return;
      if (drawing.ornament_id) {
        const oid = drawing.ornament_id;
        db.ornaments = db.ornaments.filter((o) => o.id !== oid);
        db.photos = db.photos.filter((p) => p.ornament_id !== oid);
      }
      db.drawings = db.drawings.filter((d) => d.id !== id);
      saveDB(db);
      notify('ornaments');
    },

    async listAdminGifts() {
      requireAdmin();
      const db = loadDB();
      return [...db.gifts].sort(
        (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
      );
    },

    async saveGift(input: GiftInput) {
      requireAdmin();
      const db = loadDB();
      const clean: Gift = {
        id: input.id ?? createId(),
        title: input.title.trim().slice(0, 80) || '未命名礼物',
        description: input.description.trim().slice(0, 160),
        content_type: input.content_type,
        content: input.content.slice(0, 4000),
        image_url: input.image_url ?? null,
        link_url: input.link_url?.trim() || null,
        unlock_at: input.unlock_at || null,
        is_active: input.is_active,
        sort_order: Number.isFinite(input.sort_order) ? Math.round(input.sort_order) : 0,
        created_at: nowISO(),
      };
      const idx = db.gifts.findIndex((g) => g.id === clean.id);
      if (idx >= 0) {
        clean.created_at = db.gifts[idx].created_at;
        db.gifts[idx] = clean;
      } else {
        db.gifts.push(clean);
      }
      saveDB(db);
      notify('gifts');
      return clean;
    },

    async deleteGift(id) {
      requireAdmin();
      const db = loadDB();
      db.gifts = db.gifts.filter((g) => g.id !== id);
      saveDB(db);
      notify('gifts');
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  return backend;
}
