import type { Ornament } from '../lib/types';
import { formatFriendlyDate } from '../lib/utils';
import { SparkleIcon } from './Icons';
import { Modal } from './Modal';
import { OrnamentArt } from './OrnamentArt';

interface OrnamentDetailModalProps {
  ornament: Ornament;
  onClose: () => void;
  onAddAnother: () => void;
}

export function OrnamentDetailModal({ ornament, onClose, onAddAnother }: OrnamentDetailModalProps) {
  const secret = ornament.type === 'secret';
  const large = ornament.type === 'photo' || ornament.type === 'drawing';

  return (
    <Modal
      onClose={onClose}
      title={secret ? '一份悄悄挂上的心愿' : '一枚挂在树上的心愿'}
      subtitle={secret ? '秘密挂饰' : `${formatFriendlyDate(ornament.created_at)} · 第 ${ornament.slot + 1} 个枝头`}
      size="sm"
      className="ornament-detail-modal"
    >
      <div className="ornament-detail">
        <div className={`detail-art${large ? ' is-large' : ''}`} aria-hidden="true">
          <OrnamentArt
            type={ornament.type}
            photoUrl={ornament.photo_url}
            drawingUrl={ornament.drawing_url}
          />
        </div>

        {secret ? (
          <div className="detail-secret">
            <p className="detail-secret-title">这枚金色挂饰里，藏着一句话</p>
            <p className="detail-secret-text">
              它被悄悄挂上枝头，只有圣诞树和网站主人知道里面的内容。愿这份心意被温柔收藏。
            </p>
          </div>
        ) : (
          <>
            <p className="detail-nickname">
              <strong>{ornament.nickname || '一位朋友'}</strong>
              <span> 的挂饰</span>
            </p>
            <blockquote className="detail-blessing">
              {ornament.blessing || '愿这个冬天，所有美好都如约而至。'}
            </blockquote>
            {ornament.type === 'photo' && ornament.photo_url ? (
              <p className="detail-photo-tip">这张照片已经和祝福一起，永久保存在这棵圣诞树上。</p>
            ) : null}
            {ornament.type === 'drawing' && ornament.drawing_url ? (
              <p className="detail-photo-tip">这幅手绘作品由访客亲手绘制，透明背景 PNG 原图已保存在云端。</p>
            ) : null}
          </>
        )}

        <div className="detail-actions">
          <button type="button" className="btn-subtle" onClick={onClose}>
            回到圣诞树
          </button>
          <button type="button" className="btn-gold" onClick={onAddAnother}>
            <SparkleIcon size={15} />
            我也挂一枚
          </button>
        </div>
      </div>
    </Modal>
  );
}
