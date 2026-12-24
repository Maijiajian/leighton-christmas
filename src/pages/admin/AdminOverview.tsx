import type { ReactNode } from 'react';
import type { AdminOverview as OverviewData } from '../../lib/types';
import { formatFriendlyDate } from '../../lib/utils';
import {
  ClockIcon,
  EyeOffIcon,
  GiftIcon,
  ImageIcon,
  MailOpenIcon,
  OrnamentIcon,
  SparkleIcon,
} from '../../components/Icons';

interface AdminOverviewProps {
  overview: OverviewData | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onNavigate: (section: 'letters' | 'content' | 'gifts' | 'settings') => void;
}

export function AdminOverview({
  overview,
  loading,
  error,
  onRetry,
  onNavigate,
}: AdminOverviewProps) {
  if (error && !overview) {
    return (
      <div className="admin-alert">
        <span>读取概览数据失败：{error}</span>
        <button type="button" className="btn-subtle small" onClick={onRetry}>
          重新加载
        </button>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="admin-stats-grid" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div className="admin-skeleton-card" key={i} />
        ))}
      </div>
    );
  }

  const { stats, visits } = overview;
  const maxVisit = Math.max(1, ...visits.days.map((d) => d.count));
  const hasVisits = visits.days.some((d) => d.count > 0);

  const statCards: {
    label: string;
    value: number;
    sub: string;
    icon: ReactNode;
    tone: string;
    onClick?: () => void;
  }[] = [
    {
      label: '已点亮灯光',
      value: stats.lights,
      sub: '每枚挂饰点亮一盏灯',
      icon: <SparkleIcon size={18} />,
      tone: 'gold',
    },
    {
      label: '公开挂饰',
      value: stats.ornaments,
      sub: `共提交 ${overview.totalOrnaments} 枚`,
      icon: <OrnamentIcon size={18} />,
      tone: 'green',
      onClick: () => onNavigate('content'),
    },
    {
      label: '礼物盒',
      value: overview.totalGifts,
      sub: '树底的圣诞惊喜',
      icon: <GiftIcon size={18} />,
      tone: 'red',
      onClick: () => onNavigate('gifts'),
    },
    {
      label: '公开照片',
      value: stats.photos,
      sub: `手绘作品 ${stats.drawings} 幅`,
      icon: <ImageIcon size={18} />,
      tone: 'blue',
      onClick: () => onNavigate('content'),
    },
    {
      label: '累计访问',
      value: visits.total,
      sub: `独立访客 ${visits.unique} 人`,
      icon: <ClockIcon size={18} />,
      tone: 'teal',
    },
    {
      label: '未读私信',
      value: overview.unreadLetters,
      sub: `私人信件共 ${overview.totalLetters} 封`,
      icon: <MailOpenIcon size={18} />,
      tone: 'gold',
      onClick: () => onNavigate('letters'),
    },
  ];

  return (
    <div className="admin-overview">
      <div className="admin-stats-grid">
        {statCards.map((card) => (
          <button
            key={card.label}
            type="button"
            className={`admin-stat-card tone-${card.tone}${card.onClick ? ' is-clickable' : ''}`}
            onClick={card.onClick}
            disabled={!card.onClick}
          >
            <span className="admin-stat-icon">{card.icon}</span>
            <span className="admin-stat-label">{card.label}</span>
            <strong className="admin-stat-value">{card.value}</strong>
            <small className="admin-stat-sub">{card.sub}</small>
          </button>
        ))}
      </div>

      <div className="admin-two-col">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h3>最近 7 天访问</h3>
            <span className="admin-panel-hint">每天打开网站的独立页面访问</span>
          </div>
          {hasVisits ? (
            <div className="visit-chart" role="img" aria-label="最近 7 天访问量柱状图">
              {visits.days.map((day) => {
                const height = Math.max(6, Math.round((day.count / maxVisit) * 100));
                return (
                  <div className="visit-col" key={day.date}>
                    <span className="visit-count">{day.count}</span>
                    <div className="visit-bar-track">
                      <div className="visit-bar" style={{ height: `${height}%` }} />
                    </div>
                    <span className="visit-label">{day.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="admin-empty">
              <p>最近 7 天还没有访问记录。</p>
              <small>把网站链接分享给朋友后，这里会开始出现访问数据。</small>
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h3>内容审核概况</h3>
            <span className="admin-panel-hint">已隐藏的内容不会出现在前台</span>
          </div>
          <div className="moderation-list">
            <button type="button" className="moderation-row" onClick={() => onNavigate('letters')}>
              <span className="moderation-name">
                <MailOpenIcon size={16} />
                私人信件
              </span>
              <span className="moderation-values">
                <strong>{overview.totalLetters}</strong> 封
                {overview.unreadLetters > 0 ? (
                  <em className="is-warn">未读 {overview.unreadLetters}</em>
                ) : (
                  <em className="is-clean">全部已读</em>
                )}
              </span>
            </button>
            <button type="button" className="moderation-row" onClick={() => onNavigate('content')}>
              <span className="moderation-name">
                <OrnamentIcon size={16} />
                挂饰与照片
              </span>
              <span className="moderation-values">
                <strong>{overview.totalOrnaments}</strong> 枚挂饰 · <strong>{overview.totalPhotos}</strong> 张照片 ·{' '}
                <strong>{overview.totalDrawings}</strong> 幅手绘
                {overview.hiddenOrnaments > 0 ? (
                  <em>
                    <EyeOffIcon size={12} /> 已隐藏 {overview.hiddenOrnaments}
                  </em>
                ) : null}
              </span>
            </button>
            <button type="button" className="moderation-row" onClick={() => onNavigate('gifts')}>
              <span className="moderation-name">
                <GiftIcon size={16} />
                礼物盒
              </span>
              <span className="moderation-values">
                <strong>{overview.totalGifts}</strong> 份
                <em className="is-clean">可随时编辑</em>
              </span>
            </button>
          </div>
          <div className="admin-panel-actions">
            <button type="button" className="btn-subtle small" onClick={() => onNavigate('settings')}>
              修改网站文字与音乐
            </button>
            <button type="button" className="btn-subtle small" onClick={() => onNavigate('gifts')}>
              管理礼物盒
            </button>
          </div>
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h3>最近访问</h3>
          <span className="admin-panel-hint">最多显示最近 8 次</span>
        </div>
        {visits.recent.length === 0 ? (
          <div className="admin-empty">
            <p>暂无访问记录</p>
          </div>
        ) : (
          <ul className="recent-visits">
            {visits.recent.map((visit, i) => (
              <li key={`${visit.created_at}-${i}`}>
                <span className="visit-path">{visit.path || '/'}</span>
                <span className="visit-time">{formatFriendlyDate(visit.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {loading ? <p className="admin-refreshing">正在同步最新数据…</p> : null}
    </div>
  );
}
