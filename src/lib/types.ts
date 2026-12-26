export type OrnamentType =
  | 'star'
  | 'bell'
  | 'gingerbread'
  | 'stocking'
  | 'snowman'
  | 'bear'
  | 'reindeer'
  | 'gift'
  | 'crystal'
  | 'candy'
  | 'photo'
  | 'drawing'
  | 'secret';

export interface Ornament {
  id: string;
  type: OrnamentType;
  nickname: string | null;
  blessing: string | null;
  visibility: 'public' | 'private';
  slot: number;
  photo_url: string | null;
  drawing_url: string | null;
  media_path?: string | null;
  hidden?: boolean;
  created_at: string;
}

export type OrnamentVisibility = 'public' | 'private';

export interface CreateOrnamentInput {
  type: Exclude<OrnamentType, 'secret'>;
  nickname: string;
  blessing: string;
  visibility: OrnamentVisibility;
  slot: number;
  photo_url?: string | null;
  drawing_url?: string | null;
  media_path?: string | null;
  media_kind?: 'photo' | 'drawing' | null;
}

export type LetterVisibility = 'private' | 'anonymous';

export interface PrivateLetter {
  id: string;
  nickname: string;
  contact: string | null;
  title: string;
  content: string;
  image_path: string | null;
  image_url?: string | null;
  visibility: 'private' | 'anonymous';
  is_read: boolean;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface SendLetterInput {
  nickname: string;
  contact: string;
  title: string;
  content: string;
  visibility: LetterVisibility;
  image_ref?: string | null;
}

export interface SendLetterResult {
  id: string;
  lookup_code: string;
}

export interface LetterReplyInfo {
  title: string;
  content: string;
  created_at: string;
  reply: string | null;
  replied_at: string | null;
}

export interface PrivateLetterPatch {
  is_read?: boolean;
  reply?: string | null;
}

export interface PhotoRecord {
  id: string;
  nickname: string;
  caption: string;
  image_url: string;
  storage_path: string;
  ornament_id: string | null;
  hidden: boolean;
  created_at: string;
}

export interface DrawingRecord {
  id: string;
  nickname: string;
  title: string;
  image_url: string;
  storage_path: string;
  ornament_id: string | null;
  hidden: boolean;
  created_at: string;
}

export interface Gift {
  id: string;
  title: string;
  description: string;
  content_type: 'text' | 'letter' | 'image' | 'music' | 'link';
  content: string;
  image_url: string | null;
  link_url: string | null;
  unlock_at: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  is_unlocked?: boolean;
}

export type GiftInput = Omit<Gift, 'id' | 'created_at' | 'is_unlocked'> & { id?: string };

export interface SiteSettings {
  site_name: string;
  site_name_zh: string;
  theme: string;
  tagline: string;
  greeting: string;
  intro_enabled: boolean;
  music_url: string;
  access_password_enabled: boolean;
}

export interface PublicStats {
  lights: number;
  ornaments: number;
  photos: number;
  drawings: number;
  visits: number;
  unique_visitors: number;
}

export interface VisitDay {
  date: string;
  label: string;
  count: number;
}

export interface AdminOverview {
  stats: PublicStats;
  unreadLetters: number;
  totalLetters: number;
  totalOrnaments: number;
  hiddenOrnaments: number;
  totalPhotos: number;
  totalDrawings: number;
  totalGifts: number;
  visits: {
    total: number;
    unique: number;
    days: VisitDay[];
    recent: { path: string; created_at: string }[];
  };
}

export interface UploadResult {
  url: string;
  path: string;
}

export interface AdminUser {
  email: string;
}

export interface SiteBackend {
  mode: 'local' | 'supabase';

  // ---------- 站点设置与访问密码 ----------
  getSettings(): Promise<SiteSettings>;
  updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings>;
  verifySitePassword(password: string): Promise<boolean>;
  setSitePassword(password: string): Promise<void>;

  // ---------- 公开数据 ----------
  getPublicStats(): Promise<PublicStats>;
  getPublicOrnaments(): Promise<Ornament[]>;
  createOrnament(input: CreateOrnamentInput): Promise<{ id: string }>;
  uploadPublicImage(
    blob: Blob,
    folder: 'photos' | 'drawings' | 'letters' | 'gifts',
    ext: 'jpg' | 'png',
  ): Promise<UploadResult>;
  uploadPrivateImage(blob: Blob, ext?: 'jpg' | 'png'): Promise<{ path: string }>;
  getPrivateImageUrl(path: string): Promise<string | null>;
  sendLetter(input: SendLetterInput): Promise<SendLetterResult>;
  getLetterReply(code: string): Promise<LetterReplyInfo | null>;
  recordVisit(visitorId: string, path?: string): Promise<void>;
  listPublicGifts(): Promise<Gift[]>;

  // ---------- 管理员：身份验证 ----------
  adminLogin(email: string, password: string): Promise<AdminUser>;
  adminLogout(): Promise<void>;
  getAdminUser(): Promise<AdminUser | null>;

  // ---------- 管理员：数据管理 ----------
  getAdminOverview(): Promise<AdminOverview>;
  listPrivateLetters(): Promise<PrivateLetter[]>;
  updatePrivateLetter(id: string, patch: PrivateLetterPatch): Promise<void>;
  deletePrivateLetter(id: string): Promise<void>;
  listAllOrnaments(): Promise<Ornament[]>;
  updateOrnament(id: string, patch: { hidden?: boolean; slot?: number }): Promise<void>;
  deleteOrnament(id: string): Promise<void>;
  listAdminPhotos(): Promise<PhotoRecord[]>;
  updatePhoto(id: string, patch: { hidden: boolean }): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  listAdminDrawings(): Promise<DrawingRecord[]>;
  updateDrawing(id: string, patch: { hidden: boolean }): Promise<void>;
  deleteDrawing(id: string): Promise<void>;
  listAdminGifts(): Promise<Gift[]>;
  saveGift(input: GiftInput): Promise<Gift>;
  deleteGift(id: string): Promise<void>;

  // ---------- 实时更新 ----------
  subscribe(listener: (event: string) => void): () => void;
}

export class SlotTakenError extends Error {
  constructor() {
    super('这个位置刚刚被别的朋友抢先啦，换一个位置再试试。');
    this.name = 'SlotTakenError';
  }
}

export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}
