import React, { useCallback, useEffect, useState } from "react";
import { BirthdayMemoryLink } from "../components/birthday/BirthdayMemoryLink";
import { AnniversaryCard } from "../components/dashboard/AnniversaryCard";
import { AuthScreen } from "../components/dashboard/AuthScreen";
import { CoupleMessages } from "../components/couple/CoupleMessages";
import { useCouple } from "../lib/couple/context";
import { prepareSharedPhoto } from "../lib/couple/photo";
import { EditStoryModal } from "../components/dashboard/EditStoryModal";
import { LoveTimerCard } from "../components/dashboard/LoveTimerCard";
import { SetupScreen } from "../components/dashboard/SetupScreen";
import { StoryDateButton } from "../components/dashboard/StoryDateButton";
import { getYangonDateKey } from "../lib/dashboard/date";
import type { Ripple, TimeStats } from "../lib/dashboard/types";

export default function SweetDashboard() {
  const shared = useCouple();
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localSaved, setIsSaved] = useState(
    () => localStorage.getItem("anni_date") !== null,
  );
  const [localAuthenticated, setIsAuthenticated] = useState(
    () => localStorage.getItem("is_auth") === "true",
  );
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordHint, setPasswordHint] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [anniversaryRipples, setAnniversaryRipples] = useState<Ripple[]>([]);

  const [startDate, setStartDate] = useState(() => {
    const saved = localStorage.getItem("anni_date");
    return saved ? new Date(`${saved}T00:00:00`) : new Date();
  });
  const [inputDate, setInputDate] = useState(
    () => localStorage.getItem("anni_date") || "",
  );
  const [title, setTitle] = useState(
    () => localStorage.getItem("anni_title") || "Our Love Story",
  );
  const [leftPhoto, setLeftPhoto] = useState<string | null>(() =>
    localStorage.getItem("left_photo"),
  );
  const [rightPhoto, setRightPhoto] = useState<string | null>(() =>
    localStorage.getItem("right_photo"),
  );
  const [timeStats, setTimeStats] = useState<TimeStats>({
    days: 0,
    hours: 0,
    mins: 0,
    secs: 0,
  });

  const isSaved = shared.configured ? !!shared.snapshot : localSaved;
  const isAuthenticated = shared.configured ? !!shared.user : localAuthenticated;
  const sharedDate = shared.snapshot?.couple.start_date;
  const displayDate = sharedDate ? new Date(`${sharedDate}T00:00:00`) : startDate;
  const todayKey = getYangonDateKey();
  const isThirdAnniversary = todayKey === "2026-04-17";

  const updateTimers = useCallback(() => {
    const now = new Date();
    const date = sharedDate ? new Date(`${sharedDate}T00:00:00`) : startDate;
    const diff = Math.abs(now.getTime() - date.getTime());

    setTimeStats({
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      mins: Math.floor((diff / (1000 * 60)) % 60),
      secs: Math.floor((diff / 1000) % 60),
    });

  }, [startDate, sharedDate]);

  useEffect(() => {
    if (!isSaved || !isAuthenticated) return;

    updateTimers();
    const interval = setInterval(updateTimers, 1000);
    return () => clearInterval(interval);
  }, [isSaved, isAuthenticated, updateTimers]);

  const handleSaveInitial = async () => {
    setSaveError("");
    const parsedDate = new Date(`${inputDate}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inputDate) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== inputDate || !title.trim() || title.length > 100) {
      setSaveError("Please enter a valid YYYY-MM-DD date and a title of 1–100 characters.");
      return false;
    }
    setSaving(true);
    try {
      if (shared.configured) await shared.saveStory(inputDate, title.trim());
      else {
        localStorage.setItem("anni_date", inputDate);
        localStorage.setItem("anni_title", title.trim());
        setStartDate(new Date(`${inputDate}T00:00:00`));
        setIsSaved(true);
      }
      return true;
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : "Couldn’t save our story.");
      return false;
    } finally { setSaving(false); }
  };

  const handleUnlock = () => {
    const cleanInput = passwordInput.replace(/\D/g, "");
    const cleanAnni = inputDate.replace(/\D/g, "");

    if (cleanInput === cleanAnni) {
      localStorage.setItem("is_auth", "true");
      setIsAuthenticated(true);
      window.location.reload();
    } else {
      setPasswordHint(`Hint: It's our special date!`);
      alert("Incorrect Date!");
    }
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    side: "left" | "right",
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    setUploading(true);
    setSaveError("");
    try {
      const image = await prepareSharedPhoto(file);
      if (shared.configured) await shared.savePhoto(side, image);
      else {
        localStorage.setItem(side === "left" ? "left_photo" : "right_photo", image);
        if (side === "left") setLeftPhoto(image);
        else setRightPhoto(image);
      }
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : "Couldn’t update this photo.");
    } finally { setUploading(false); }
  };

  const handleAnniversaryTouch = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const size = Math.max(box.width, box.height) * 0.9;
    const ripple: Ripple = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      size,
    };

    setAnniversaryRipples((prev) => [...prev, ripple]);
    setTimeout(() => {
      setAnniversaryRipples((prev) =>
        prev.filter((item) => item.id !== ripple.id),
      );
    }, 850);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#FFF0F3] via-[#FFF7F9] to-[#FFE5EC] font-sans text-[#590D22] selection:bg-[#FF4D6D]/30 pb-20">
      {!isSaved && (
        <>
        <SetupScreen
          inputDate={inputDate}
          title={title}
          onInputDateChange={setInputDate}
          onTitleChange={setTitle}
          onSave={handleSaveInitial}
        />
        {saveError && <p role="alert" className="px-6 text-center text-sm text-[#A4133C]">{saveError}</p>}
        </>
      )}

      {isSaved && !isAuthenticated && (
        <AuthScreen
          passwordInput={passwordInput}
          passwordHint={passwordHint}
          onPasswordInputChange={setPasswordInput}
          onUnlock={handleUnlock}
        />
      )}

      {isSaved && isAuthenticated && (
        <div className="max-w-xl mx-auto px-6 py-10 space-y-8">
          <header className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[4px] text-[#C9184A]">A little world of us</p>
            <h1 className="mt-3 font-serif text-4xl text-[#800F2F]">Always, you &amp; me.</h1>
            <p lang="my" className="mt-3 text-sm leading-7 text-[#800F2F]/70">မနဲ့အတူ ရှိတဲ့နေ့တိုင်းက အမှတ်တရပါပဲ။</p>
          </header>
          {isThirdAnniversary && (
            <AnniversaryCard
              ripples={anniversaryRipples}
              onPointerDown={handleAnniversaryTouch}
            />
          )}

          <StoryDateButton
            title={shared.snapshot?.couple.title ?? title}
            startDate={displayDate}
            onClick={() => {
              if (shared.readOnly) { setSaveError("Reconnect or enable your VPN to update our story."); return; }
              setInputDate(shared.snapshot?.couple.start_date ?? inputDate);
              setTitle(shared.snapshot?.couple.title ?? title);
              setSaveError("");
              setShowEditModal(true);
            }}
          />

          <LoveTimerCard
            leftPhoto={shared.configured ? shared.snapshot?.photos.left ?? null : leftPhoto}
            rightPhoto={shared.configured ? shared.snapshot?.photos.right ?? null : rightPhoto}
            uploading={uploading || shared.readOnly}
            timeStats={timeStats}
            onPhotoUpload={handlePhotoUpload}
          />

          {uploading && <p role="status" className="text-center text-xs text-[#986975]">{shared.configured ? "Updating your shared photo…" : "Updating your photo on this device…"}</p>}
          {saveError && !showEditModal && <p role="alert" className="text-sm text-[#A4133C]">{saveError}</p>}
          <BirthdayMemoryLink />
          <CoupleMessages />
        </div>
      )}

      <EditStoryModal
        isOpen={showEditModal}
        inputDate={inputDate}
        title={title}
        onInputDateChange={setInputDate}
        onTitleChange={setTitle}
        saving={saving}
        error={saveError}
        onClose={() => { if (!saving) setShowEditModal(false); }}
        onSave={() => { void handleSaveInitial().then((saved) => { if (saved) setShowEditModal(false); }); }}
      />
    </div>
  );
}

