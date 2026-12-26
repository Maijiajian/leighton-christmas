import { useEffect, useState } from 'react';
import type { Gift } from '../lib/types';
import { formatDateTime, formatUnlockCountdown, isSafeHttpUrl } from '../lib/utils';
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  GiftIcon,
  LockIcon,
  MusicNoteIcon,
} from './Icons';
import { GiftBoxArt } from './ChristmasTree';
import { Modal } from './Modal';

interface GiftsModalProps {
  gifts: Gift[];
  focusGiftId?: string | null;
  onClose: () => void;
}

export function GiftsModal({ gifts, focusGiftId = null, onClose }: GiftsModalProps) {
  const initial =
    focusGiftId && gifts.some((g) => g.id === focusGiftId) ? focusGiftId : null;
  const [selectedId, setSelectedId] = useState<string | null>(initial);
  const [, setTick] = useState(0);
  const selected = selectedId ? gifts.find((g) => g.id === selectedId) ?? null : null;
  const locked = selected ? selected.is_unlocked === false : false;
  const selectedIndex = selected ? gifts.findIndex((g) => g.id === selected.id) : -1;

  useEffect(() => {
    if (!locked) return;
    const timer = window.setInterval(() => setTick((v) => v + 1), 30000);
    return () => window.clearInterval(timer);
  }, [locked]);

  const closeDetail = () => setSelectedId(null);

  return (
    <Modal
      onClose={onClose}
      title={selected ? selected.title : '树底的礼物盒'}
      subtitle={
        selected
          ? locked
            ? '这份礼物还在等待它的时刻'
            : selected.description || '一份来自植树人的圣诞心意'
          : '点击礼物盒，拆开一份藏在树下的惊喜'
      }
      size="md"
      className="gifts-modal"
    >
      {selected ? (
        <div className="gift-detail">
          <button type="button" className="back-link" onClick={closeDetail}>
            <ArrowLeftIcon size={15} />
            返回所有礼物
          </button>

          {locked ? (
            <div className="gift-locked">
              <div className="gift-locked-art" aria-hidden="true">
                <GiftBoxArt variant={Math.max(0, selectedIndex)} locked />
              </div>
              <span className="gift-lock-badge">
                <LockIcon size={15} />
                尚未解锁
              </span>
              <h3>{selected.title}</h3>
              <p>{selected.description || '这份礼物需要再等一等。'}</p>
              {selected.unlock_at ? (
                <div className="gift-unlock">
                  <ClockIcon size={15} />
                  <span>
                    将于 {formatDateTime(selected.unlock_at)} 解锁 ·{' '}
                    {formatUnlockCountdown(selected.unlock_at)}
                  </span>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="gift-open">
              <div className="gift-open-head">
                <span className="gift-open-art" aria-hidden="true">
                  <GiftBoxArt variant={Math.max(0, selectedIndex)} />
                </span>
                <div>
                  <h3>{selected.title}</h3>
                  <p>{selected.description}</p>
                </div>
              </div>

              {selected.content_type === 'image' ? (
                selected.image_url ? (
                  <figure className="gift-figure">
                    <img src={selected.image_url} alt={selected.title} loading="lazy" />
                    {selected.content ? <figcaption>{selected.content}</figcaption> : null}
                  </figure>
                ) : (
                  <p className="form-note">植树人还没有为这份礼物上传图片。</p>
                )
              ) : null}

              {selected.content_type === 'music' ? (
                <div className="gift-music">
                  <div className="gift-music-head">
                    <MusicNoteIcon size={20} />
                    <span>点开播放，听听植树人为你准备的旋律</span>
                  </div>
                  {isSafeHttpUrl(selected.link_url) || isSafeHttpUrl(selected.content) ? (
                    <audio controls preload="none" src={selected.link_url || selected.content} />
                  ) : null}
                  {selected.link_url && selected.content ? <p>{selected.content}</p> : null}
                </div>
              ) : null}

              {selected.content_type === 'link' ? (
                <div className="gift-link">
                  {selected.content ? <p className="gift-text">{selected.content}</p> : null}
                  {isSafeHttpUrl(selected.link_url) ? (
                    <a
                      className="btn-gold"
                      href={selected.link_url ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      打开这份惊喜
                      <ChevronRightIcon size={15} />
                    </a>
                  ) : (
                    <p className="form-note">植树人还没有填写链接地址。</p>
                  )}
                </div>
              ) : null}

              {selected.content_type === 'text' || selected.content_type === 'letter' ? (
                selected.content.trim() ? (
                  <div className={`gift-paper${selected.content_type === 'letter' ? ' is-letter' : ''}`}>
                    {selected.content_type === 'letter' ? (
                      <span className="gift-paper-seal" aria-hidden="true">
                        L
                      </span>
                    ) : null}
                    {selected.content.split('\n').map((line, i) =>
                      line.trim() ? <p key={i}>{line}</p> : <br key={`br-${i}`} />,
                    )}
                  </div>
                ) : (
                  <p className="form-note">这份礼物还没有写下内容。</p>
                )
              ) : null}
            </div>
          )}

          <div className="gift-detail-foot">
            <button type="button" className="btn-subtle" onClick={onClose}>
              收好礼物，回到圣诞树
            </button>
          </div>
        </div>
      ) : gifts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-art" aria-hidden="true">
            <GiftIcon size={30} />
          </div>
          <h3>树底还没有礼物盒</h3>
          <p>植树人正在准备惊喜，先去看看圣诞树吧。</p>
          <button type="button" className="btn-gold small" onClick={onClose}>
            回到圣诞树
          </button>
        </div>
      ) : (
        <div className="gift-grid">
          {gifts.map((gift, i) => (
            <button
              key={gift.id}
              type="button"
              className={`gift-card${gift.is_unlocked === false ? ' is-locked' : ''}`}
              onClick={() => setSelectedId(gift.id)}
            >
              <span className="gift-card-art" aria-hidden="true">
                <GiftBoxArt variant={i} locked={gift.is_unlocked === false} />
              </span>
              <span className="gift-card-body">
                <strong>{gift.title}</strong>
                <small>{gift.description || '一份小小的圣诞心意'}</small>
                <span className="gift-card-status">
                  {gift.is_unlocked === false ? (
                    <>
                      <LockIcon size={12} />
                      尚未解锁
                    </>
                  ) : (
                    <>
                      <GiftIcon size={12} />
                      点击打开
                    </>
                  )}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
