import { useCallback, useEffect, useRef, useState } from 'react';
import { createMusicEngine, describeMusic, type MusicEngine } from '../lib/music';
import { ChevronDownIcon, MusicNoteIcon, PauseIcon, PlayIcon, VolumeIcon } from './Icons';

interface MusicControlProps {
  musicUrl: string;
}

export function MusicControl({ musicUrl }: MusicControlProps) {
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [error, setError] = useState('');
  const engineRef = useRef<MusicEngine | null>(null);
  const volumeRef = useRef(volume);
  const rootRef = useRef<HTMLDivElement | null>(null);

  volumeRef.current = volume;

  useEffect(() => {
    let engine: MusicEngine | null = null;
    try {
      engine = createMusicEngine(musicUrl);
      engine.setVolume(volumeRef.current);
    } catch (e) {
      engine = null;
      setError(e instanceof Error ? e.message : '背景音乐初始化失败');
    }
    engineRef.current = engine;
    setPlaying(false);
    setError('');
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [musicUrl]);

  const toggle = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) {
      setError('背景音乐暂时不可用。');
      return;
    }
    if (engine.isPlaying) {
      engine.pause();
      setPlaying(false);
      return;
    }
    try {
      setError('');
      engine.setVolume(volumeRef.current);
      await engine.play();
      setPlaying(true);
    } catch (e) {
      setPlaying(false);
      setError(e instanceof Error ? e.message : '无法播放背景音乐。');
    }
  }, []);

  const changeVolume = (value: number) => {
    setVolume(value);
    engineRef.current?.setVolume(value);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="music-control" ref={rootRef}>
      <div className={`music-pill${playing ? ' is-playing' : ''}`}>
        <button
          type="button"
          className="music-main"
          onClick={() => void toggle()}
          aria-label={playing ? '暂停背景音乐' : '播放背景音乐'}
          title={playing ? '暂停背景音乐' : '播放背景音乐'}
        >
          <MusicNoteIcon size={16} />
          <span className="music-eq" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="music-label">{playing ? '正在播放' : '冬夜旋律'}</span>
        </button>
        <button
          type="button"
          className="music-more"
          onClick={() => setOpen((v) => !v)}
          aria-label="音量与音乐开关"
          aria-expanded={open}
        >
          <ChevronDownIcon size={14} />
        </button>
      </div>

      {open ? (
        <div className="music-panel" role="dialog" aria-label="背景音乐控制">
          <div className="music-panel-head">
            <span className="music-panel-title">{describeMusic(musicUrl)}</span>
            <button
              type="button"
              className={`switch${playing ? ' is-on' : ''}`}
              onClick={() => void toggle()}
              role="switch"
              aria-checked={playing}
              aria-label="背景音乐开关"
            >
              <span />
            </button>
          </div>
          <button type="button" className="music-play-btn" onClick={() => void toggle()}>
            {playing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
            <span>{playing ? '暂停音乐' : '播放音乐'}</span>
          </button>
          <label className="music-volume">
            <VolumeIcon size={16} />
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => changeVolume(Number(e.target.value) / 100)}
              aria-label="音乐音量"
            />
            <span>{Math.round(volume * 100)}%</span>
          </label>
          {error ? <p className="music-error">{error}</p> : null}
          <p className="music-hint">
            {musicUrl ? '音乐来自植树人在后台设置的链接' : '内置八音盒旋律，无需加载音频文件'}
          </p>
        </div>
      ) : null}
    </div>
  );
}
