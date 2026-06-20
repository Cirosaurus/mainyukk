'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Scroll, Sparkles, Calendar, Clock, Sun, Moon, Lock, MessageCircle, ShoppingBasket, CloudRain, Volume2, VolumeX, Download, Share2 } from 'lucide-react';
import * as htmlToImage from 'html-to-image';

// Rute spot kabur tombol Game Lain (Makin absurd posisinya)
const SNEAKY_POSITIONS = [
  { x: 0, y: 0 },       
  { x: 50, y: -120 },   
  { x: -130, y: -50 },  
  { x: 110, y: 50 },    
  { x: -70, y: 130 }    
];

export default function Home() {
  const [step, setStep] = useState(1);
  const [agreed, setAgreed] = useState(false);

  // State Baru untuk Step 2 (Pertanyaan Main)
  const [showYay, setShowYay] = useState(false);
  const [catThievesVisible, setCatThievesVisible] = useState(false);
  const [isNoBtnEaten, setIsNoBtnEaten] = useState(false);
  
  // State Baru untuk Tanggal & Jam AM/PM
  const [tanggalPilihan, setTanggalPilihan] = useState("Hari Ini");
  const [isMalesButtonVisible, setIsMalesButtonVisible] = useState(true);
  const [isPM, setIsPM] = useState(true); // Default Malam (PM)
  
  const [jamPilihan, setJamPilihan] = useState("19:00");
  const [angle, setAngle] = useState(210); 
  
  const [gameBtnPos, setGameBtnPos] = useState(SNEAKY_POSITIONS[0]);
  const [gameBtnAttempts, setGameBtnAttempts] = useState(0);
  const [isGameBtnGone, setIsGameBtnGone] = useState(false);

  // State Fitur Hujan Kucing + Minigame Keranjang
  const [cats, setCats] = useState([]);
  const [isShowerMode, setIsShowerMode] = useState(false);
  const [score, setScore] = useState(0);

  // State untuk Audio Background
  const [isPlayingMusic, setIsPlayingMusic] = useState(true); 
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Efek buat play otomatis pas web dibuka
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.play().catch(() => {
        setIsPlayingMusic(false);
      });
    }
  }, []);

  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlayingMusic) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlayingMusic(!isPlayingMusic);
    }
  };

  const clockRef = useRef<HTMLDivElement | null>(null);
  const isDraggingClock = useRef(false);
  const catIdRef = useRef(0);
  const gameAreaRef = useRef<HTMLDivElement | null>(null); 
  const basketRef = useRef<HTMLDivElement | null>(null);

  const angkaJam = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  // ================= 🐱 ENGINE TABRAKAN (COLLISION DETECTION) =================
  useEffect(() => {
    let animationFrameId: number;

    const checkCollisions = () => {
      if (!basketRef.current || !gameAreaRef.current) {
        animationFrameId = requestAnimationFrame(checkCollisions);
        return;
      }

      const basketRect = basketRef.current.getBoundingClientRect();
      const gameAreaRect = gameAreaRef.current.getBoundingClientRect();

      setCats((prevCats) => {
        let pointsEarned = 0;

        const filtered = prevCats.filter((cat: any) => {
          const elapsed = performance.now() - cat.startTime;
          const progress = elapsed / (cat.duration * 1000);
          
          if (progress >= 1) return false; 

          const catXAbs = gameAreaRect.left + (cat.x / 100) * gameAreaRect.width;
          const catYAbs = gameAreaRect.top + (progress * 1.15) * gameAreaRect.height; 

          // Hitbox DIPERBESAR biar kucing ga gampang lolos
          const isYHit = catYAbs >= basketRect.top - 50 && catYAbs <= basketRect.bottom + 20;
          const isXHit = catXAbs >= basketRect.left - 50 && catXAbs <= basketRect.right + 50;

          if (isYHit && isXHit) {
            // Trik cegah dobel poin gara-gara Strict Mode di React
            if (!cat.isCaught) {
              cat.isCaught = true;
              pointsEarned += 1;
            }
            return false; 
          }

          return true;
        });

        // Set poin di luar update state langsung biar ga ke-trigger 2 kali
        if (pointsEarned > 0) {
          setTimeout(() => setScore((s) => s + pointsEarned), 0);
        }
        
        return filtered;
      });

      animationFrameId = requestAnimationFrame(checkCollisions);
    };

    animationFrameId = requestAnimationFrame(checkCollisions);
    return () => cancelAnimationFrame(animationFrameId);
  }, []); // Hapus isShowerMode dari dependency biar hitungannya konstan

  // ================= 🐱 SPAWN GENERATOR HUJAN KUCING =================
  useEffect(() => {
    const spawnCat = () => {
      const maxCats = isShowerMode ? 45 : 12;
      setCats((prevCats: any) => {
        if (prevCats.length >= maxCats) return prevCats;

        catIdRef.current += 1;
        const randomType = Math.floor(Math.random() * 3) + 1;
        const randomX = Math.random() * 85 + 7; 
        const randomSize = isShowerMode ? Math.random() * 35  + 35 : Math.random() * 40 + 40;
        const randomDuration = isShowerMode ? Math.random() * 1.2 + 1.0 : Math.random() * 3.5 + 3.5;

        return [
          ...prevCats,
          {
            id: catIdRef.current,
            src: `/meong${randomType}.png`,
            x: randomX,
            size: randomSize,
            duration: randomDuration,
            startTime: performance.now(),
            isCaught: false // Penanda poin
          },
        ];
      });
    };

    const intervalTime = isShowerMode ? 120 : 900;
    const interval = setInterval(spawnCat, intervalTime);
    return () => clearInterval(interval);
  }, [isShowerMode]);

  const triggerCatShower = () => {
    setIsShowerMode(true);
    confetti({ particleCount: 50, spread: 60, colors: ['#ff758f', '#ffffff'] });
    setTimeout(() => { setIsShowerMode(false); }, 5000);
  };

  // --- LOGIKA MUTERIN JARUM JAM ---
  const getCoordinates = (e: any) => {
    if (e.touches && e.touches.length > 0) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  };

  const handleClockMath = (clientX: number, clientY: number) => {
    if (!clockRef.current) return;
    const rect = clockRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    let radians = Math.atan2(clientY - centerY, clientX - centerX);
    let degrees = radians * (180 / Math.PI) + 90;
    if (degrees < 0) degrees += 360;
    
    const snappedAngle = Math.round(degrees / 30) * 30; 
    setAngle(snappedAngle);
  };

  // UPDATE otomatis teks jam 
  useEffect(() => {
    let h = Math.round(angle / 30) % 12;
    let finalHour = isPM ? (h === 0 ? 12 : h + 12) : (h === 0 ? 0 : h);
    
    if (isPM && h === 0) finalHour = 12;
    if (isPM && h !== 0) finalHour = h + 12;
    if (!isPM && h === 0) finalHour = 0;
    if (!isPM && h !== 0) finalHour = h;

    setJamPilihan(`${finalHour.toString().padStart(2, '0')}:00`);
  }, [angle, isPM]);

  const handleStart = (e: any) => {
    isDraggingClock.current = true;
    const { x, y } = getCoordinates(e);
    handleClockMath(x, y);
  };

  const handleMove = (e: any) => {
    if (!isDraggingClock.current) return;
    if (e.cancelable) e.preventDefault(); 
    const { x, y } = getCoordinates(e);
    handleClockMath(x, y);
  };

  useEffect(() => {
    const handleStop = () => { isDraggingClock.current = false; };
    window.addEventListener('mouseup', handleStop);
    window.addEventListener('touchend', handleStop);
    
    const clockElement = clockRef.current;
    if (clockElement) {
      clockElement.addEventListener('touchmove', handleMove, { passive: false });
    }

    return () => {
      window.removeEventListener('mouseup', handleStop);
      window.removeEventListener('touchend', handleStop);
      if (clockElement) {
        clockElement.removeEventListener('touchmove', handleMove);
      }
    };
  }, []);

  const handleGameBtnEvade = () => {
    const nextAttempt = gameBtnAttempts + 1;
    if (nextAttempt >= SNEAKY_POSITIONS.length) {
      setIsGameBtnGone(true);
    } else {
      setGameBtnAttempts(nextAttempt);
      setGameBtnPos(SNEAKY_POSITIONS[nextAttempt]);
    }
  };

  const handleShareWA = () => {
    confetti({ particleCount: 150, spread: 80 });
    const nomorWA = "6281234567890"; 
    const teksWA = `Halo! Aku udah acc kontrak mabar Identity V buat ${tanggalPilihan.toLowerCase()} jam ${jamPilihan} nanti. Jangan telat ya, see yaa! ;p`;
    window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(teksWA)}`, '_blank');
  };

  // Tentukan gambar keranjang (Dynamic Basket)
  let currentBasketImg = "/basket.png"; // Poin 0
  if (score === 1) currentBasketImg = "/basket1.png";
  else if (score === 2) currentBasketImg = "/basket2.png";
  else if (score >= 3) currentBasketImg = "/basket3.png";

  return (
    <main 
      ref={gameAreaRef}
      className="min-h-screen bg-[#fff0f3] text-[#4a3b32] flex flex-col justify-center items-center p-6 font-sans select-none overflow-hidden relative"
    >
      {/* ================= AUDIO PLAYER & BUTTON ================= */}
      <audio ref={audioRef} src="/bgm.mp3" autoPlay loop />
      <div className="absolute top-4 right-4 z-50 pointer-events-auto">
        <button 
          onClick={toggleAudio}
          className="bg-white/90 border-2 border-[#4a3b32] p-2.5 rounded-full shadow-[3px_3px_0px_0px_#4a3b32] hover:bg-zinc-100 transition-all active:translate-y-0.5 active:shadow-none"
        >
          {isPlayingMusic ? <Volume2 size={20} className="text-[#4a3b32]" /> : <VolumeX size={20} className="text-gray-400" />}
        </button>
      </div>
      
      {/* ================= BACKGROUND LAYER ================= */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {cats.map((cat: any) => (
          <motion.img
            key={cat.id}
            src={cat.src}
            alt="meong"
            style={{
              position: 'absolute',
              left: `${cat.x}%`,
              width: `${cat.size * 1.5}px`, 
              height: `${cat.size}px`,
              objectFit: 'fill',
              top: '-60px',
            }}
            animate={{ y: '115vh', rotate: 360 }}
            transition={{
              duration: cat.duration,
              ease: isShowerMode ? 'linear' : 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* ================= INTERFACES LAYER ================= */}
      <div className="z-10 w-full flex justify-center items-center pointer-events-auto">
        <AnimatePresence mode="wait">
          
         {/* STEP 1: CONTRACT (TERMS & POLICIES) */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="w-full max-w-sm bg-white border-4 border-[#4a3b32] rounded-3xl p-6 shadow-[8px_8px_0px_0px_#4a3b32]">
              <h2 className="text-xl font-black flex items-center justify-center gap-2 tracking-tight mb-4 uppercase">
                <Scroll size={24}/> Terms & Policies
              </h2>
              
              <div className="bg-[#fff8f9] border-2 border-[#4a3b32] rounded-2xl p-4 text-xs space-y-3 max-h-52 overflow-y-auto font-medium text-justify">
                <p>
                  <strong>Pasal 1: Kesiapan Entitas.</strong> Kamu memastikan sedang tidak sibuk, tidak sakit, tidak ada urusan lain, dan tidak memaksakan diri untuk bermain.
                </p>
                <p>
                  <strong>Pasal 2: Infrastruktur & Logistik.</strong> Pastikan kondisi device dalam keadaan aman, jaringan internet lancar, status baterai mencukupi, charger standby, dan jangan lupa siapkan air minum di tumbler jika diperlukan.
                </p>
                <p>
                  <strong>Pasal 3: Persetujuan Mandiri.</strong> idk pastikan kamu emang mau main aja hwwhhewh.
                </p>
              </div>

              <label className="flex items-center gap-3 cursor-pointer my-5 text-xs font-bold">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="w-5 h-5 accent-[#ff758f] rounded cursor-pointer" />
                <span>Saya telah membaca dan menyetujui seluruh kebijakan di atas.</span>
              </label>

              <button disabled={!agreed} onClick={() => setStep(2)} className={`w-full py-3 rounded-2xl font-black border-2 border-[#4a3b32] text-sm shadow-[4px_4px_0px_0px_#4a3b32] transition-all ${agreed ? 'bg-[#ff758f] text-white hover:bg-[#ff4d6d] active:translate-y-1 active:shadow-none' : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none border-gray-300'}`}>
                <span className="flex items-center justify-center gap-2">ACCEPT </span>
              </button>
            </motion.div>
          )}

          {/* STEP 2: MAU MAIN TIDAK? (NEW) */}
          {step === 2 && (
            <motion.div key="s2_new" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-sm bg-white border-4 border-[#4a3b32] rounded-3xl p-8 text-center shadow-[8px_8px_0px_0px_#4a3b32] overflow-hidden relative min-h-[220px] flex flex-col justify-center">
              
              {/* Overlay PNG Yay (Kaya Confetti) */}
              <AnimatePresence>
                {showYay && (
                  <motion.img 
                    initial={{ scale: 0, y: 50, opacity: 0 }} 
                    animate={{ scale: 1, y: -30, opacity: 1 }} 
                    exit={{ opacity: 0 }} 
                    src="/yay.png" // Asset PNG lu
                    className="absolute z-50 w-40 h-40 left-1/2 -ml-20 top-1/2 -mt-20 pointer-events-none object-contain drop-shadow-xl" 
                  />
                )}
              </AnimatePresence>

              <h2 className="text-xl font-black mb-8 relative z-10 text-[#4a3b32]">hi, mau main? 'w' </h2>

              <div className="flex justify-center gap-6 relative">
                {/* Tombol YES (Hijau) */}
                <button 
                  onClick={() => {
                    setShowYay(true);
                    setTimeout(() => { setShowYay(false); setStep(3); }, 2000); // 2 detik pamerin animasi YAY
                  }} 
                  className="w-28 h-12 bg-[#60d394] hover:bg-[#4bc17e] text-white font-black rounded-2xl border-2 border-[#4a3b32] shadow-[4px_4px_0px_0px_#4a3b32] active:translate-y-1 active:shadow-none transition-all relative z-10 tracking-widest"
                >
                  YES
                </button>

                {/* Wadah Tombol NO & Pasukan Meong */}
                <div className="relative w-28 h-12">
                  {/* Kucing yang lari bawa tombol */}
                  <motion.div
                    initial={{ x: 200, opacity: 0 }}
                    animate={catThievesVisible ? { x: -350, opacity: 1 } : { x: 200, opacity: 0 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                    className="absolute top-1/2 -mt-4 -right-16 flex items-center gap-0 z-20 pointer-events-none"
                  >
                    <img src="/meong1.png" alt="cat" className="w-10 h-10 object-contain scale-x-[-1]" />
                    <img src="/meong2.png" alt="cat" className="w-10 h-10 object-contain scale-x-[-1]" />
                    <img src="/meong3.png" alt="cat" className="w-10 h-10 object-contain scale-x-[-1]" />
                  </motion.div>

                  {/* Tombol NO (Merah) - Dibuat Absolute biar bisa lari */}
                  {!isNoBtnEaten && (
                    <motion.button
                      onClick={() => {
                        setCatThievesVisible(true);
                        setTimeout(() => setIsNoBtnEaten(true), 1500); // Waktu ilang pas kucing udah lewat
                      }}
                      animate={catThievesVisible ? { x: -350, opacity: 0 } : { x: 0, opacity: 1 }}
                      transition={{ duration: 1.5, ease: "easeInOut" }}
                      className="absolute inset-0 w-full h-full bg-[#ff758f] hover:bg-[#ff4d6d] text-white font-black rounded-2xl border-2 border-[#4a3b32] shadow-[4px_4px_0px_0px_#4a3b32] tracking-widest z-10"
                    >
                      NO
                    </motion.button>
                  )}
                </div>
              </div>

              {/* Teks Nyeleneh Kalo Tombol NO Udah Ilang */}
              {isNoBtnEaten && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute bottom-4 left-0 right-0 text-[10px] text-zinc-400 font-bold italic mt-4">
                  yah dibawa kabur sama meong :p
                </motion.p>
              )}
            </motion.div>
          )}

          {/* STEP 3: PILIH TANGGAL */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-sm bg-white border-4 border-[#4a3b32] rounded-3xl p-6 text-center shadow-[8px_8px_0px_0px_#4a3b32]">
              <h2 className="text-lg font-black mb-4 flex items-center justify-center gap-2">
                <Calendar size={20}/> KAPANN??
              </h2>
              <div className="flex flex-col gap-3">
                <button onClick={() => { setTanggalPilihan("Hari Ini"); setStep(4); }} className="w-full bg-[#fff0f3] hover:bg-[#ff758f] hover:text-white text-[#4a3b32] font-black py-3 rounded-2xl border-2 border-[#4a3b32] transition-colors shadow-[4px_4px_0px_0px_#4a3b32] active:translate-y-1 active:shadow-none">
                  HARI INI
                </button>
                <button onClick={() => { setTanggalPilihan("Besok"); setStep(4); }} className="w-full bg-[#fff0f3] hover:bg-[#ff758f] hover:text-white text-[#4a3b32] font-black py-3 rounded-2xl border-2 border-[#4a3b32] transition-colors shadow-[4px_4px_0px_0px_#4a3b32] active:translate-y-1 active:shadow-none">
                  BESOK
                </button>
                
                <AnimatePresence>
                  {isMalesButtonVisible && (
                    <div 
                      className="relative w-full mt-2 group cursor-pointer" 
                      onClick={() => setIsMalesButtonVisible(false)}
                    >
                      <div className="w-full py-3 border-2 border-transparent opacity-0 pointer-events-none font-black">
                        NANTI AH MALES
                      </div>
                      <motion.div
                        initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                        exit={{ opacity: 0, x: -60, y: 300, rotate: -45 }}
                        transition={{ duration: 1.2, ease: "easeIn" }}
                        className="absolute inset-0 flex justify-center items-center bg-zinc-200 group-hover:bg-zinc-300 text-zinc-500 font-black rounded-2xl border-2 border-zinc-400"
                        style={{ clipPath: "polygon(0 0, 50% 0, 42% 40%, 55% 60%, 45% 100%, 0 100%)" }}
                      >
                        NANTI AH MALES
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                        exit={{ opacity: 0, x: 60, y: 300, rotate: 45 }}
                        transition={{ duration: 1.2, ease: "easeIn" }}
                        className="absolute inset-0 flex justify-center items-center bg-zinc-200 group-hover:bg-zinc-300 text-zinc-500 font-black rounded-2xl border-2 border-zinc-400"
                        style={{ clipPath: "polygon(50% 0, 100% 0, 100% 100%, 45% 100%, 55% 60%, 42% 40%)" }}
                      >
                        NANTI AH MALES
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {/* STEP 4: JAM INTERAKTIF + DAY/NIGHT */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-sm bg-white border-4 border-[#4a3b32] rounded-3xl p-6 text-center shadow-[8px_8px_0px_0px_#4a3b32]">
              <h2 className="text-lg font-black mb-1 flex items-center justify-center gap-2">
                <Clock size={20}/> JAM BERAPA?
              </h2>
              <p className="text-xs text-gray-500 mb-4 font-medium">pilih day/night n pencet angka di jam!</p>

              {/* TOGGLE AM / PM */}
              <div className="flex justify-center bg-zinc-100 rounded-xl p-1 mb-5 border-2 border-[#4a3b32]">
                <button onClick={() => setIsPM(false)} className={`flex-1 py-2 text-[10px] font-black tracking-widest rounded-lg transition-all ${!isPM ? 'bg-white shadow-[0px_2px_0px_0px_#4a3b32] border-2 border-[#4a3b32] text-black' : 'text-gray-400 border-2 border-transparent'}`}>
                  <span className="flex items-center justify-center gap-1.5"><Sun size={12} strokeWidth={3}/> DAY (AM)</span>
                </button>
                <button onClick={() => setIsPM(true)} className={`flex-1 py-2 text-[10px] font-black tracking-widest rounded-lg transition-all ${isPM ? 'bg-[#333a56] text-white shadow-[0px_2px_0px_0px_#4a3b32] border-2 border-[#4a3b32]' : 'text-gray-400 border-2 border-transparent'}`}>
                  <span className="flex items-center justify-center gap-1.5"><Moon size={12} strokeWidth={3}/> NIGHT (PM)</span>
                </button>
              </div>

              {/* --- JAM INTERAKTIF + KUCING --- */}
              <div 
                ref={clockRef} onMouseDown={handleStart} onTouchStart={handleStart} 
                className="relative w-56 h-56 border-8 border-black rounded-full mx-auto flex justify-center items-center mb-6 shadow-md overflow-hidden cursor-grab active:cursor-grabbing transition-colors duration-300"
                style={{ 
                  backgroundColor: isPM ? '#333A56' : '#FFEB94' 
                }}
              >
                <div className="absolute inset-0 flex justify-center items-center opacity-40 pointer-events-none">
                  <img 
                    src={isPM ? '/sleeping_cat.png' : '/waking_cat.png'} 
                    alt="cat icon" 
                    className="w-34 h-34 object-contain"
                  />
                </div>

                {angkaJam.map((num, i) => {
                  const rot = i * 30;
                  return (
                    <div 
                      key={num} 
                      className={`absolute inset-2 text-center pointer-events-none font-black text-xl transition-colors duration-300 ${isPM ? 'text-white' : 'text-black'}`} 
                      style={{ transform: `rotate(${rot}deg)` }}
                    >
                      <span className="inline-block" style={{ transform: `rotate(-${rot}deg)` }}>{num}</span>
                    </div>
                  );
                })}

                <div className="w-4 h-4 bg-white border-2 border-black rounded-full z-20 shadow" />

                <div 
                  style={{ transform: `rotate(${angle}deg)` }} 
                  className={`absolute w-1.5 h-20 bg-black border ${isPM ? 'border-white/30' : 'border-black'} origin-bottom bottom-1/2 rounded-full transition-all duration-75 z-10`} 
                />
              </div>

              <div className="bg-[#fff0f3] border-2 border-[#4a3b32] inline-block px-6 py-2 rounded-2xl text-lg font-mono font-black text-black tracking-wider mb-6">
                {jamPilihan} WIB
              </div>

              <button onClick={() => setStep(5)} className="w-full bg-[#ff758f] text-white hover:bg-[#ff4d6d] font-black py-3 rounded-2xl text-sm border-2 border-[#4a3b32] shadow-[4px_4px_0px_0px_#4a3b32] active:translate-y-1 active:shadow-none transition-all">
                <span className="flex items-center justify-center gap-2">PILIH GAME</span>
              </button>
            </motion.div>
          )}

         {/* STEP 5: PILIH GAME */}
          {step === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -20 }} className="w-full max-w-sm bg-white border-4 border-[#4a3b32] rounded-3xl p-5 text-center shadow-[8px_8px_0px_0px_#4a3b32] flex flex-col justify-between relative">
              <div>
                <h2 className="text-xl font-black mb-1">PILIH GAME</h2>
                <p className="text-xs text-gray-500 font-medium mb-4">silakan tentukan mau main game apa {tanggalPilihan.toLowerCase()} :D</p>
              </div>

              {/* Grid Tombol Pilihan */}
              <div className="grid grid-cols-2 gap-4 items-start relative mt-2">
                
                {/* Opsi 1: Identity V */}
                <div className="flex flex-col items-center">
                  <div className="w-full h-24 bg-[#fff0f3] border-2 border-[#4a3b32] rounded-xl overflow-hidden mb-3 flex justify-center items-center">
                    <img src="idv.png" alt="IDV" className="w-16 h-16 object-contain" />
                  </div>
                  <button onClick={() => setStep(6)} className="w-full bg-[#ff758f] hover:bg-[#ff4d6d] text-white font-black py-2.5 px-2 rounded-xl border-2 border-[#4a3b32] text-xs tracking-wider transition-colors shadow-[2px_2px_0px_0px_#4a3b32] active:translate-y-0.5 active:shadow-none">
                    IDENTITY V
                  </button>
                </div>

                {/* Opsi 2: Game Lain */}
                <div className="flex flex-col items-center relative w-full">
                  <div className="w-full h-24 bg-gray-100 border-2 border-[#4a3b32] rounded-xl overflow-hidden mb-3 flex justify-center items-center">
                    <img src="idk.jpg" alt="Other" className="w-16 h-16 object-contain" />
                  </div>
                  {!isGameBtnGone && (
                    <motion.button
                      animate={{ x: gameBtnPos.x, y: gameBtnPos.y }}
                      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                      onMouseEnter={handleGameBtnEvade} 
                      onClick={handleGameBtnEvade}      
                      className="w-full bg-zinc-200 hover:bg-zinc-300 text-[#4a3b32] font-black py-2.5 px-2 rounded-xl border-2 border-[#4a3b32] text-xs tracking-wider transition-colors shadow-[2px_2px_0px_0px_#4a3b32] relative z-30 whitespace-nowrap cursor-pointer"
                    >
                      GAME LAIN
                    </motion.button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 italic min-h-[16px] mt-3 font-medium">
                {isGameBtnGone ? "tombolnya capek kabur, main IDV aja hwhwhehw" : ""}
              </p>

              {/* Kotak GIF Mabar Sebelumnya */}
              <div className="mt-4 w-full flex flex-col items-center border-t-2 border-dashed border-zinc-200 pt-4">
                <p className="text-xs font-black text-[#4a3b32] mb-2 tracking-wide uppercase">Our Previous Game Clip</p>
                <div className="w-full h-32 bg-[#fff8f9] border-2 border-[#4a3b32] rounded-xl overflow-hidden flex justify-center items-center shadow-[4px_4px_0px_0px_#4a3b32]">
                  {/* Ganti src ini dengan nama file GIF lu yang ada di folder public */}
                  <img src="clip.gif" alt="Previous Mabar Clip" className="w-full h-full object-cover" />
                </div>
              </div>
            </motion.div>
          )}

   {/* STEP 6: CANVA FORM FILLER & SHARE */}
          {step === 6 && (
            <motion.div key="s6" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm flex flex-col items-center pb-10">
              
              {/* KARTU UNDANGAN (Dikasih ID biar bisa di-capture) */}
              <div 
                id="undangan-card"
                className="relative w-full aspect-[9/13] max-w-[310px] border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_#4a3b32] overflow-hidden bg-cover bg-center bg-white"
                style={{ backgroundImage: `url('/undangan.png')` }}
              >
                {/* Font diganti ke style tulisan tangan biar senada sama gambar */}
                <div className="absolute inset-0 p-6 text-black" style={{ fontFamily: '"Comic Sans MS", "Chalkboard SE", "Marker Felt", sans-serif' }}>
                  
                  {/* TEXT TANGGAL (Di bawah "when :") */}
                  <div className="absolute top-[51%] left-0 right-0 text-center">
                    <span className="text-lg font-black text-gray-800 tracking-wide">
                      {tanggalPilihan}, jam {jamPilihan} WIB
                    </span>
                  </div>

                  {/* TEXT GAME (Di bawah "what r we playing :") */}
                  <div className="absolute top-[72%] left-0 right-0 text-center">
                    <span className="text-xl font-bold text-[#2d2d2d]">
                      identity V
                    </span>
                  </div>

                  {/* TEXT SEE YA (Dinaikin dikit ke 22% biar ga nutupin kucing & laptop di bawah) */}
                  <div className="absolute bottom-[-1%] left-0 right-0 text-center px-4">
                    <p className="text-[12px] font-bold text-gray-700 border-black/10 py-1.5 px-3 rounded-xl inline-block">
                      see yaa jam {jamPilihan}, jangan lupa! ;p
                    </p>
                  </div>

                </div>
              </div>

              {/* TOMBOL-TOMBOL AKSI */}
              <div className="w-full max-w-[310px] mt-6 flex flex-col gap-3">
                
                {/* Tombol Download */}
                <button 
                  onClick={async () => {
                    try {
                      const element = document.getElementById('undangan-card');
                      if (!element) return;
                      
                      // Pake htmlToImage buat render ke PNG menghindari error "lab" tailwind
                      const dataUrl = await htmlToImage.toPng(element, { pixelRatio: 2, cacheBust: true });
                      const link = document.createElement('a');
                      link.download = 'hi.png';
                      link.href = dataUrl;
                      link.click();
                    } catch (err) {
                      console.error("Error html-to-image:", err);
                      alert("Gagal unduh gambar! Coba cek 'Console' buat liat detail errornya.");
                    }
                  }} 
                  className="w-full bg-[#fbe068] hover:bg-[#ffd166] text-[#4a3b32] font-black py-3.5 rounded-xl border-2 border-[#4a3b32] text-xs tracking-wider shadow-[4px_4px_0px_0px_#4a3b32] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                 <Download size={18} strokeWidth={2.5} /> DOWNLOAD GAMBAR
                </button>

                {/* Tombol Share Web API */}
                <button 
                  onClick={async () => {
                    try {
                      const element = document.getElementById('undangan-card');
                      if (!element) return;
                      
                      // Render ke Blob buat fitur Share native HP
                      const blob = await htmlToImage.toBlob(element, { pixelRatio: 2, cacheBust: true });
                      
                      if (blob && navigator.share) {
                        const file = new File([blob], 'hi.png', { type: 'image/png' });
                        await navigator.share({
                          title: 'hi, ayo mainn :3',
                          text: `main yuk :3 ${tanggalPilihan} jam ${jamPilihan} WIB yaa.`,
                          files: [file]
                        });
                      } else {
                        alert('Browser kamu ga support share langsung, pakai tombol UNDUH terus kirim manual aja ya!');
                      }
                    } catch (err) {
                      console.error("Error share html-to-image:", err);
                    }
                  }}
                  className="w-full bg-[#a2d2ff] hover:bg-[#8ebbff] text-[#4a3b32] font-black py-3.5 rounded-xl border-2 border-[#4a3b32] text-xs tracking-wide shadow-[4px_4px_0px_0px_#4a3b32] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                 <Share2 size={18} strokeWidth={2.5} /> SHARE 
                </button>
                
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* ================= HUD MENU LAYER ================= */}
      <div className="absolute top-4 left-4 z-50 flex flex-col gap-2 pointer-events-auto">
        <div className="bg-white/90 border-2 border-[#4a3b32] px-4 py-1.5 rounded-full text-xs font-black shadow-[3px_3px_0px_0px_#4a3b32] text-center">
          <span className="flex items-center justify-center gap-1.5"><ShoppingBasket size={14}/> Ditangkap: <span className="text-[#ff758f] ml-1">{score}</span></span>
        </div>
        
        <button 
          onClick={triggerCatShower}
          disabled={isShowerMode}
          className={`border-2 border-[#4a3b32] text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_#4a3b32] active:translate-y-0.5 active:shadow-none ${isShowerMode ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-[#fbe068] text-[#4a3b32] hover:bg-[#ffd166]'}`}
        >
          {isShowerMode ? (
            <span className="flex items-center justify-center gap-1"><CloudRain size={14}/> Showering!!</span>
          ) : (
            <span className="flex items-center justify-center gap-1"><CloudRain size={14}/> Make It Rain</span>
          )}
        </button>
      </div>

      {/* Posisi Awal Basket (Gambar Berubah Sesuai Skor) */}
      <motion.div
        ref={basketRef}
        drag 
        dragConstraints={gameAreaRef} 
        dragElastic={0.02}
        dragMomentum={true} 
        className="absolute bottom-10 left-10 w-40 h-36 flex justify-center items-center pointer-events-auto cursor-grab active:cursor-grabbing z-40"
      >
        <img 
          src={currentBasketImg} 
          alt="basket" 
          className="w-full h-full object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.3)] pointer-events-none transition-all duration-300"
        />
      </motion.div>

    </main>
  );
}