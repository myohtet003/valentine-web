import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { Link } from "react-router-dom";
import { BirthdayDashboard } from "./BirthdayDashboard";

interface BirthdayExperienceProps {
  leftPhoto: string | null;
  rightPhoto: string | null;
}

export function BirthdayExperience({
  leftPhoto,
  rightPhoto,
}: BirthdayExperienceProps) {
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const enabledRef = useRef(false);
  const voicePlayingRef = useRef(false);

  useEffect(
    () => () => {
      enabledRef.current = false;
      const music = musicRef.current;
      if (music) {
        music.onended = null;
        music.pause();
      }
      voiceRef.current?.pause();
    },
    [],
  );

  const playMusic = () => {
    const music = musicRef.current;
    if (!music) return;
    setMusicError(false);
    void music
      .play()
      .then(() => {
        if (
          musicRef.current !== music ||
          !enabledRef.current ||
          voicePlayingRef.current
        )
          music.pause();
      })
      .catch(() => {
        if (
          musicRef.current !== music ||
          !enabledRef.current ||
          voicePlayingRef.current
        )
          return;
        enabledRef.current = false;
        setMusicEnabled(false);
        setMusicError(true);
      });
  };

  const startMusic = () => {
    if (musicRef.current) return;
    const music = new Audio("/audio/birthday_song.mp3");
    music.volume = 0.45;
    musicRef.current = music;
    music.loop = true;
    enabledRef.current = true;
    setMusicEnabled(true);
    if (!voicePlayingRef.current) playMusic();
  };

  const toggleMusic = () => {
    if (!musicRef.current) {
      startMusic();
      return;
    }
    enabledRef.current = !enabledRef.current;
    setMusicEnabled(enabledRef.current);
    if (!enabledRef.current) musicRef.current?.pause();
    else if (!voicePlayingRef.current) playMusic();
  };

  const handleVoicePlay = (audio: HTMLAudioElement) => {
    voiceRef.current = audio;
    voicePlayingRef.current = true;
    musicRef.current?.pause();
  };

  const handleVoiceStop = () => {
    voicePlayingRef.current = false;
    if (enabledRef.current) playMusic();
  };

  return (
    <div className="relative bg-[#FFF0F3]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
        <Link
          to="/memory"
          className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-3 text-xs font-semibold text-[#A4133C] focus-visible:outline-2 focus-visible:outline-[#C9184A]"
        >
          <ArrowLeft size={14} /> Our memories
        </Link>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicEnabled ? "Turn birthday music off" : "Turn birthday music on"}
          aria-pressed={musicEnabled}
          className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-3 text-xs font-semibold text-[#A4133C] focus-visible:outline-2 focus-visible:outline-[#C9184A]"
        >
          {musicEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />} Music{" "}
          {musicEnabled ? "on" : "off"}
        </button>
      </div>
      {musicError && (
        <p
          role="status"
          className="px-5 pt-2 text-center text-xs text-[#A4133C]"
        >
          Music couldn’t play. Tap Music to try again.
        </p>
      )}
      <BirthdayDashboard
        leftPhoto={leftPhoto}
        rightPhoto={rightPhoto}
        onVoicePlay={handleVoicePlay}
        onVoiceStop={handleVoiceStop}
      />
    </div>
  );
}
