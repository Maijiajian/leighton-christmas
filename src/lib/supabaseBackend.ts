import { createClient, type PostgrestError, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS, SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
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
  type OrnamentType,
  type PhotoRecord,
  type PrivateLetter,
  type PublicStats,
  type SendLetterInput,
  type SiteBackend,
  type SiteSettings,
  type VisitDay,
} from './types';
import { createId, normalizeLookupCode } from './utils';

/**
 * Supabase 云端模式：
 * - 数据库读写全部经过 RLS 行级安全策略
 * - 私有信件表 private_messages 对匿名访客完全不可读，仅管理员（profiles.role = 'admin'）可读
 * - 公开数据中的私密挂饰由 public_ornaments 视图脱敏为「秘密挂饰」
 */

type Row = Record<string, unknown>;

function asString(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function asNumber(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asBool(v: unknown, fallback = false): boolean {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return fallback;
}

function asStringOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function mapOrnament(row: Row): Ornament {
  return {
    id: asString(row.id),
    type: asString(row.type, 'star') as OrnamentType,
    nickname: asStringOrNull(row.nickname),
    blessing: asStringOrNull(row.blessing),
    visibility: row.visibility === 'private' ? 'private' : 'public',
    slot: asNumber(row.slot),
    photo_url: asStringOrNull(row.photo_url),
    drawing_url: asStringOrNull(row.drawing_url),
    media_path: asStringOrNull(row.media_path),
    hidden: asBool(row.hidden, false),
    created_at: asString(row.created_at),
  };
}

function mapGift(row: Row): Gift {
  const contentType = asString(row.content_type, 'text');
  return {
    id: asString(row.id),
    title: asString(row.title),
    description: asString(row.description),
    content_type:
      contentType === 'letter' ||
      contentType === 'image' ||
      contentType === 'music' ||
      contentType === 'link'
        ? contentType
        : 'text',
    content: asString(row.content),
    image_url: asStringOrNull(row.image_url),
    link_url: asStringOrNull(row.link_url),
    unlock_at: asStringOrNull(row.unlock_at),
    is_active: asBool(row.is_active, true),
    sort_order: asNumber(row.sort_order, 0),
    created_at: asString(row.created_at),
    is_unlocked: row.is_unlocked === undefined ? undefined : asBool(row.is_unlocked, true),
  };
}

function mapPhoto(row: Row): PhotoRecord {
  return {
    id: asString(row.id),
    nickname: asString(row.nickname),
    caption: asString(row.caption),
    image_url: asString(row.image_url),
    storage_path: asString(row.storage_path),
    ornament_id: asStringOrNull(row.ornament_id),
    hidden: asBool(row.hidden, false),
    created_at: asString(row.created_at),
  };
}

function mapDrawing(row: Row): DrawingRecord {
  return {
    id: asString(row.id),
    nickname: asString(row.nickname),
    title: asString(row.title),
    image_url: asString(row.image_url),
    storage_path: asString(row.storage_path),
    ornament_id: asStringOrNull(row.ornament_id),
    hidden: asBool(row.hidden, false),
    created_at: asString(row.created_at),
  };
}

function mapPrivateLetter(row: Row): PrivateLetter {
  return {
    id: asString(row.id),
    nickname: asString(row.nickname),
    contact: asStringOrNull(row.contact),
    title: asString(row.title),
    content: asString(row.content),
    image_path: asStringOrNull(row.image_path),
    visibility: row.visibility === 'anonymous' ? 'anonymous' : 'private',
    is_read: asBool(row.is_read, false),
    reply: asStringOrNull(row.reply),
    replied_at: asStringOrNull(row.replied_at),
    created_at: asString(row.created_at),
  };
}

function raise(error: PostgrestError | Error | null | undefined, fallback: string): never {
  if (error && 'code' in error && error.code === '23505') {
    const text = `${error.message ?? ''} ${error.details ?? ''}`;
    if (/slot|ornaments_slot|duplicate key/i.test(text)) throw new SlotTakenError();
  }
  const message = error && 'message' in error ? error.message : '';
  if (/rate_limited/i.test(message)) {
    throw new AppError('操作有点频繁啦，休息一小会儿再试试吧。');
  }
  throw new AppError(message ? `${fallback}：${message}` : fallback);
}

function unwrap<T>(res: { data: T | null; error: PostgrestError | null }, fallback: string): T {
  if (res.error) raise(res.error, fallback);
  return (res.data ?? []) as T;
}

export function createSupabaseBackend(): SiteBackend {
  const client: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  let subscriptionSeq = 0;

  const backend: SiteBackend = {
    mode: 'supabase',

    async getSettings() {
      const { data, error } = await client
        .from('site_settings')
        .select('key,value')
        .eq('is_public', true);
      if (error) raise(error, '读取网站设置失败');
      const settings: SiteSettings = { ...DEFAULT_SETTINGS };
      (data ?? []).forEach((row) => {
        const key = asString((row as Row).key);
        const value = (row as Row).value;
        switch (key) {
          case 'site_name':
            settings.site_name = asString(value, settings.site_name);
            break;
          case 'site_name_zh':
            settings.site_name_zh = asString(value, settings.site_name_zh);
            break;
          case 'theme':
            settings.theme = asString(value, settings.theme);
            break;
          case 'tagline':
            settings.tagline = asString(value, settings.tagline);
            break;
          case 'greeting':
            settings.greeting = asString(value, settings.greeting);
            break;
          case 'intro_enabled':
            settings.intro_enabled = asBool(value, true);
            break;
          case 'music_url':
            settings.music_url = asString(value, '');
            break;
          case 'access_password_enabled':
            settings.access_password_enabled = asBool(value, false);
            break;
          default:
            break;
        }
      });
      return settings;
    },

    async updateSettings(patch) {
      if (patch.access_password_enabled === false) {
        const { error } = await client.rpc('admin_set_site_password', { p_password: '' });
        if (error) raise(error, '关闭访问密码失败');
      }
      const now = new Date().toISOString();
      const rows: { key: string; value: unknown; is_public: boolean; updated_at: string }[] = [];
      const push = (key: keyof SiteSettings) => {
        if (patch[key] !== undefined) {
          rows.push({ key, value: patch[key], is_public: true, updated_at: now });
        }
      };
      (['site_name', 'site_name_zh', 'theme', 'tagline', 'greeting', 'intro_enabled', 'music_url'] as const).forEach(
        push,
      );
      if (rows.length > 0) {
        const { error } = await client.from('site_settings').upsert(rows, { onConflict: 'key' });
        if (error) raise(error, '保存网站设置失败');
      }
      return backend.getSettings();
    },

    async verifySitePassword(password) {
      const { data, error } = await client.rpc('verify_site_password', { p_password: password });
      if (error) raise(error, '验证访问密码失败');
      return Boolean(data);
    },

    async setSitePassword(password) {
      const { error } = await client.rpc('admin_set_site_password', { p_password: password });
      if (error) raise(error, '设置访问密码失败');
    },

    async getPublicStats() {
      const { data, error } = await client.rpc('get_public_stats');
      if (error) raise(error, '读取网站统计失败');
      const row = (data ?? {}) as Row;
      return {
        lights: asNumber(row.lights),
        ornaments: asNumber(row.ornaments),
        photos: asNumber(row.photos),
        drawings: asNumber(row.drawings),
        visits: asNumber(row.visits),
        unique_visitors: asNumber(row.unique_visitors),
      };
    },

    async getPublicOrnaments() {
      const res = await client.from('public_ornaments').select('*').order('slot', { ascending: true });
      const rows = unwrap<Row[]>(res, '读取挂饰失败');
      return rows.map(mapOrnament);
    },

    async createOrnament(input: CreateOrnamentInput) {
      const { data, error } = await client.rpc('create_ornament', {
        p_type: input.type,
        p_nickname: input.nickname,
        p_blessing: input.blessing,
        p_visibility: input.visibility,
        p_slot: input.slot,
        p_photo_url: input.photo_url ?? null,
        p_drawing_url: input.drawing_url ?? null,
        p_media_path: input.media_path ?? null,
        p_media_kind: input.media_kind ?? null,
      });
      if (error) raise(error, '悬挂挂饰失败');
      return { id: asString(data) };
    },

    async uploadPublicImage(blob, folder, ext) {
      if (blob.size > 5 * 1024 * 1024) throw new AppError('图片超过 5MB，请换一张小一点的图片。');
      const path = `${folder}/${createId()}.${ext}`;
      const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
      const { error } = await client.storage
        .from('public-media')
        .upload(path, blob, { contentType, upsert: false, cacheControl: '31536000' });
      if (error) raise(error, '图片上传失败');
      const { data } = client.storage.from('public-media').getPublicUrl(path);
      return { url: data.publicUrl, path };
    },

    async uploadPrivateImage(blob, ext = 'jpg') {
      if (blob.size > 5 * 1024 * 1024) throw new AppError('图片超过 5MB，请换一张小一点的图片。');
      const path = `letters/${createId()}.${ext}`;
      const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
      const { error } = await client.storage
        .from('private-letters')
        .upload(path, blob, { contentType, upsert: false });
      if (error) raise(error, '信件图片上传失败');
      return { path };
    },

    async getPrivateImageUrl(path) {
      if (!path) return null;
      if (path.startsWith('https://') || path.startsWith('http://') || path.startsWith('data:')) {
        return path;
      }
      const { data, error } = await client.storage.from('private-letters').createSignedUrl(path, 3600);
      if (error || !data) return null;
      return data.signedUrl;
    },

    async sendLetter(input: SendLetterInput) {
      const { data, error } = await client.rpc('send_letter', {
        p_nickname: input.nickname,
        p_contact: input.contact || null,
        p_title: input.title,
        p_content: input.content,
        p_visibility: input.visibility,
        p_image_ref: input.image_ref ?? null,
      });
      if (error) raise(error, '寄出信件失败');
      // 新版 send_letter 返回 { id, lookup_code }；旧版只返回 uuid 字符串，做兼容处理
      const row = Array.isArray(data) ? data[0] : data;
      if (typeof row === 'string') {
        return { id: row, lookup_code: '' };
      }
      if (row && typeof row === 'object') {
        const obj = row as Row;
        return {
          id: asString(obj.id),
          lookup_code: normalizeLookupCode(asString(obj.lookup_code)),
        };
      }
      return { id: '', lookup_code: '' };
    },

    async getLetterReply(code) {
      const normalized = normalizeLookupCode(code);
      if (normalized.length < 8) return null;
      const { data, error } = await client.rpc('get_letter_reply', { p_code: normalized });
      if (error) {
        if (error.code === 'PGRST202' || /get_letter_reply/i.test(error.message ?? '')) {
          throw new AppError('回信查询功能还没有在数据库启用，请稍后再试。');
        }
        raise(error, '查询回信失败');
      }
      const row = Array.isArray(data) ? data[0] : data;
      if (!row || typeof row !== 'object') return null;
      const obj = row as Row;
      return {
        title: asString(obj.title),
        content: asString(obj.content),
        created_at: asString(obj.created_at),
        reply: asStringOrNull(obj.reply),
        replied_at: asStringOrNull(obj.replied_at),
      };
    },

    async recordVisit(visitorId, path = '/') {
      try {
        const referrer =
          typeof document !== 'undefined' && document.referrer ? document.referrer.slice(0, 300) : null;
        await client.rpc('record_visit', {
          p_visitor_id: visitorId,
          p_path: path,
          p_referrer: referrer,
        });
      } catch (e) {
        console.warn('recordVisit failed', e);
      }
    },

    async listPublicGifts() {
      const { data, error } = await client.rpc('get_public_gifts');
      if (error) raise(error, '读取礼物盒失败');
      const rows = Array.isArray(data) ? (data as Row[]) : [];
      return rows.map(mapGift);
    },

    // ---------- 管理员 ----------
    async adminLogin(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user) throw new AppError('邮箱或密码不正确。');
      const { data: admin, error: roleError } = await client.rpc('is_admin');
      if (roleError || !admin) {
        await client.auth.signOut();
        throw new AppError('这个账号还不是管理员。请先按 README 把该账号设为管理员。');
      }
      return { email: data.user.email ?? email };
    },

    async adminLogout() {
      await client.auth.signOut();
    },

    async getAdminUser() {
      const { data, error } = await client.auth.getSession();
      if (error || !data.session?.user) return null;
      const { data: admin } = await client.rpc('is_admin');
      if (!admin) return null;
      return { email: data.session.user.email ?? '' };
    },

    async getAdminOverview(): Promise<AdminOverview> {
      const [statsRes, lettersRes, ornamentsRes, photosRes, drawingsRes, giftsRes, visitsRes] =
        await Promise.all([
          client.rpc('get_public_stats'),
          client.from('private_messages').select('is_read'),
          client.from('ornaments').select('hidden'),
          client.from('photos').select('id'),
          client.from('drawings').select('id'),
          client.from('gifts').select('id'),
          client
            .from('visits')
            .select('visitor_id,path,created_at')
            .order('created_at', { ascending: false })
            .limit(3000),
        ]);
      if (statsRes.error) raise(statsRes.error, '读取统计失败');
      if (lettersRes.error) raise(lettersRes.error, '读取私信数量失败');
      if (ornamentsRes.error) raise(ornamentsRes.error, '读取挂饰数量失败');
      if (photosRes.error) raise(photosRes.error, '读取照片数量失败');
      if (drawingsRes.error) raise(drawingsRes.error, '读取手绘数量失败');
      if (giftsRes.error) raise(giftsRes.error, '读取礼物盒数量失败');
      if (visitsRes.error) raise(visitsRes.error, '读取访问统计失败');

      const statsRow = (statsRes.data ?? {}) as Row;
      const stats: PublicStats = {
        lights: asNumber(statsRow.lights),
        ornaments: asNumber(statsRow.ornaments),
        photos: asNumber(statsRow.photos),
        drawings: asNumber(statsRow.drawings),
        visits: asNumber(statsRow.visits),
        unique_visitors: asNumber(statsRow.unique_visitors),
      };

      const letters = (lettersRes.data ?? []) as Row[];
      const ornaments = (ornamentsRes.data ?? []) as Row[];
      const visits = (visitsRes.data ?? []) as Row[];

      const days: VisitDay[] = [];
      const dayKeys: string[] = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const key = toDateKey(d);
        dayKeys.push(key);
        days.push({ date: key, label: `${d.getMonth() + 1}/${d.getDate()}`, count: 0 });
      }
      visits.forEach((v) => {
        const created = asString(v.created_at);
        if (!created) return;
        const idx = dayKeys.indexOf(toDateKey(new Date(created)));
        if (idx >= 0) days[idx].count += 1;
      });

      let hiddenOrnaments = 0;
      ornaments.forEach((o) => {
        if (asBool(o.hidden, false)) hiddenOrnaments += 1;
      });

      return {
        stats,
        unreadLetters: letters.filter((l) => !asBool(l.is_read, false)).length,
        totalLetters: letters.length,
        totalOrnaments: ornaments.length,
        hiddenOrnaments,
        totalPhotos: photosRes.data?.length ?? 0,
        totalDrawings: drawingsRes.data?.length ?? 0,
        totalGifts: giftsRes.data?.length ?? 0,
        visits: {
          total: stats.visits,
          unique: stats.unique_visitors,
          days,
          recent: visits.slice(0, 8).map((v) => ({
            path: asString(v.path, '/'),
            created_at: asString(v.created_at),
          })),
        },
      };
    },

    async listPrivateLetters() {
      const res = await client
        .from('private_messages')
        .select('*')
        .order('created_at', { ascending: false });
      const rows = unwrap<Row[]>(res, '读取私人信件失败');
      return rows.map(mapPrivateLetter);
    },

    async updatePrivateLetter(id, patch) {
      const payload: Record<string, unknown> = {};
      if (patch.is_read !== undefined) payload.is_read = patch.is_read;
      if (patch.reply !== undefined) {
        const reply = patch.reply === null ? '' : patch.reply.trim();
        if (Array.from(reply).length > 800) throw new AppError('回信最多 800 个字，请精简一下。');
        if (reply) {
          payload.reply = reply;
          payload.replied_at = new Date().toISOString();
          payload.is_read = true;
        } else {
          payload.reply = null;
          payload.replied_at = null;
        }
      }
      if (Object.keys(payload).length === 0) return;
      const { error } = await client.from('private_messages').update(payload).eq('id', id);
      if (error) {
        if (/reply|replied_at|lookup_code|schema cache/i.test(error.message ?? '')) {
          throw new AppError(
            '数据库还没有「植树人回信」字段，请在 Supabase SQL Editor 重新执行最新的 supabase/schema.sql。',
          );
        }
        raise(error, '更新信件失败');
      }
    },

    async deletePrivateLetter(id) {
      const { error } = await client.from('private_messages').delete().eq('id', id);
      if (error) raise(error, '删除私人信件失败');
    },

    async listAllOrnaments() {
      const res = await client.from('ornaments').select('*').order('slot', { ascending: true });
      const rows = unwrap<Row[]>(res, '读取挂饰列表失败');
      return rows.map(mapOrnament);
    },

    async updateOrnament(id, patch) {
      const payload: Record<string, unknown> = {};
      if (patch.slot !== undefined) payload.slot = patch.slot;
      if (patch.hidden !== undefined) payload.hidden = patch.hidden;
      const { error } = await client.from('ornaments').update(payload).eq('id', id);
      if (error) raise(error, '更新挂饰失败');
    },

    async deleteOrnament(id) {
      const { data, error } = await client
        .from('ornaments')
        .select('media_path')
        .eq('id', id)
        .maybeSingle();
      if (error) raise(error, '读取挂饰失败');
      const { error: delError } = await client.from('ornaments').delete().eq('id', id);
      if (delError) raise(delError, '删除挂饰失败');
      const mediaPath = (data as Row | null)?.media_path;
      if (typeof mediaPath === 'string' && mediaPath.startsWith('photos/')) {
        await client.storage.from('public-media').remove([mediaPath]);
      } else if (typeof mediaPath === 'string' && mediaPath.startsWith('drawings/')) {
        await client.storage.from('public-media').remove([mediaPath]);
      }
    },

    async listAdminPhotos() {
      const res = await client.from('photos').select('*').order('created_at', { ascending: false });
      const rows = unwrap<Row[]>(res, '读取照片列表失败');
      return rows.map(mapPhoto);
    },

    async updatePhoto(id, patch) {
      const { data, error } = await client
        .from('photos')
        .select('ornament_id')
        .eq('id', id)
        .maybeSingle();
      if (error) raise(error, '读取照片失败');
      const ornamentId = (data as Row | null)?.ornament_id;
      if (typeof ornamentId === 'string') {
        const { error: ornError } = await client
          .from('ornaments')
          .update({ hidden: patch.hidden })
          .eq('id', ornamentId);
        if (ornError) raise(ornError, '更新照片状态失败');
      }
      const { error: photoError } = await client
        .from('photos')
        .update({ hidden: patch.hidden })
        .eq('id', id);
      if (photoError) raise(photoError, '更新照片状态失败');
    },

    async deletePhoto(id) {
      const { data, error } = await client
        .from('photos')
        .select('id,ornament_id,storage_path')
        .eq('id', id)
        .maybeSingle();
      if (error) raise(error, '读取照片失败');
      const row = (data ?? null) as Row | null;
      if (!row) return;
      const ornamentId = asStringOrNull(row.ornament_id);
      if (ornamentId) {
        const { error: delError } = await client.from('ornaments').delete().eq('id', ornamentId);
        if (delError) raise(delError, '删除照片失败');
      } else {
        const { error: delError } = await client.from('photos').delete().eq('id', id);
        if (delError) raise(delError, '删除照片失败');
      }
      const path = asString(row.storage_path);
      if (path && !path.startsWith('http') && !path.startsWith('data:') && !path.startsWith('local/')) {
        await client.storage.from('public-media').remove([path]);
      }
    },

    async listAdminDrawings() {
      const res = await client.from('drawings').select('*').order('created_at', { ascending: false });
      const rows = unwrap<Row[]>(res, '读取手绘列表失败');
      return rows.map(mapDrawing);
    },

    async updateDrawing(id, patch) {
      const { data, error } = await client
        .from('drawings')
        .select('ornament_id')
        .eq('id', id)
        .maybeSingle();
      if (error) raise(error, '读取手绘作品失败');
      const ornamentId = (data as Row | null)?.ornament_id;
      if (typeof ornamentId === 'string') {
        const { error: ornError } = await client
          .from('ornaments')
          .update({ hidden: patch.hidden })
          .eq('id', ornamentId);
        if (ornError) raise(ornError, '更新手绘状态失败');
      }
      const { error: drawingError } = await client
        .from('drawings')
        .update({ hidden: patch.hidden })
        .eq('id', id);
      if (drawingError) raise(drawingError, '更新手绘状态失败');
    },

    async deleteDrawing(id) {
      const { data, error } = await client
        .from('drawings')
        .select('id,ornament_id,storage_path')
        .eq('id', id)
        .maybeSingle();
      if (error) raise(error, '读取手绘作品失败');
      const row = (data ?? null) as Row | null;
      if (!row) return;
      const ornamentId = asStringOrNull(row.ornament_id);
      if (ornamentId) {
        const { error: delError } = await client.from('ornaments').delete().eq('id', ornamentId);
        if (delError) raise(delError, '删除手绘作品失败');
      } else {
        const { error: delError } = await client.from('drawings').delete().eq('id', id);
        if (delError) raise(delError, '删除手绘作品失败');
      }
      const path = asString(row.storage_path);
      if (path && !path.startsWith('http') && !path.startsWith('data:') && !path.startsWith('local/')) {
        await client.storage.from('public-media').remove([path]);
      }
    },

    async listAdminGifts() {
      const res = await client
        .from('gifts')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      const rows = unwrap<Row[]>(res, '读取礼物盒失败');
      return rows.map(mapGift);
    },

    async saveGift(input: GiftInput) {
      const payload = {
        title: input.title,
        description: input.description,
        content_type: input.content_type,
        content: input.content,
        image_url: input.image_url,
        link_url: input.link_url,
        unlock_at: input.unlock_at || null,
        is_active: input.is_active,
        sort_order: input.sort_order,
      };
      if (input.id) {
        const { data, error } = await client
          .from('gifts')
          .update(payload)
          .eq('id', input.id)
          .select('*')
          .single();
        if (error) raise(error, '保存礼物盒失败');
        return mapGift(data as Row);
      }
      const { data, error } = await client.from('gifts').insert(payload).select('*').single();
      if (error) raise(error, '创建礼物盒失败');
      return mapGift(data as Row);
    },

    async deleteGift(id) {
      const { error } = await client.from('gifts').delete().eq('id', id);
      if (error) raise(error, '删除礼物盒失败');
    },

    subscribe(listener) {
      subscriptionSeq += 1;
      const channel = client.channel(`leighton-site-realtime-${subscriptionSeq}`);
      const tables: [string, string][] = [
        ['ornaments', 'ornaments'],
        ['private_messages', 'letters'],
        ['site_settings', 'settings'],
        ['gifts', 'gifts'],
      ];
      tables.forEach(([table, event]) => {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
          try {
            listener(event);
          } catch {
            /* ignore listener errors */
          }
        });
      });
      channel.subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };

  return backend;
}
