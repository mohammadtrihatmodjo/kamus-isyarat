import React, { useState, useEffect } from "react";
import { getCustomSignForLetter } from "../utils/customSignDatabase";
import { Sparkles, Image as ImageIcon } from "lucide-react";

interface SignHandSvgProps {
  letter: string;
  className?: string;
  containerClassName?: string;
  size?: number;
  highlight?: boolean;
  animate?: boolean;
  showLabel?: boolean;
}

export const SignHandSvg: React.FC<SignHandSvgProps> = ({
  letter,
  className = "w-24 h-24",
  containerClassName = "",
  highlight = false,
  animate = true,
  showLabel = false,
}) => {
  const upper = (letter || "A").trim().toUpperCase()[0] || "A";
  const [customImage, setCustomImage] = useState<string | null>(() =>
    getCustomSignForLetter(upper)
  );

  // Listen to custom SIBI sign updates in real time
  useEffect(() => {
    setCustomImage(getCustomSignForLetter(upper));

    const handleUpdate = (e: any) => {
      const updatedLetter = e.detail?.letter;
      if (updatedLetter === "ALL" || updatedLetter === upper) {
        setCustomImage(getCustomSignForLetter(upper));
      }
    };

    window.addEventListener("sibi_sign_updated", handleUpdate);
    return () => {
      window.removeEventListener("sibi_sign_updated", handleUpdate);
    };
  }, [upper]);

  // If a custom image exists in the database for this letter, render it!
  if (customImage) {
    return (
      <div
        className={`relative inline-flex flex-col items-center justify-center rounded-2xl overflow-hidden transition-all duration-300 ${
          highlight
            ? "ring-4 ring-yellow-400 shadow-md bg-yellow-50"
            : "border-2 border-slate-200 bg-white"
        }`}
      >
        <div className={`relative ${className} flex items-center justify-center p-0.5`}>
          <img
            src={customImage}
            alt={`Isyarat SIBI Huruf ${upper}`}
            className={`w-full h-full object-cover rounded-xl transition-transform duration-300 ${
              animate ? "hover:scale-105" : ""
            }`}
          />
        </div>
        {showLabel && (
          <div className="py-1 px-2 flex items-center gap-1 bg-slate-50 w-full justify-center border-t border-slate-100">
            <span className="font-black text-sm text-blue-950 font-mono">{upper}</span>
            <span className="text-[9px] font-black uppercase text-blue-700 bg-blue-100 px-1 rounded">
              SIBI
            </span>
          </div>
        )}
      </div>
    );
  }

  // High-clarity 26-Letter SIBI Vector Graphics
  const renderHandShape = () => {
    switch (upper) {
      case "A":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            {/* Wrist */}
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Palm base */}
            <rect x="35" y="42" width="30" height="34" rx="8" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* 4 Folded fingers with knuckles */}
            <rect x="37" y="44" width="6.5" height="18" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="44" y="43" width="6.5" height="19" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="51" y="44" width="6.5" height="18" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="58" y="46" width="6" height="16" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            {/* Thumb standing upright beside index */}
            <path d="M 28 65 C 24 55, 27 34, 34 32 C 38 30, 41 35, 38 48 C 36 56, 33 66, 35 70" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <ellipse cx="33" cy="35" rx="3" ry="4.5" fill="#FFF" stroke="#78350F" strokeWidth="1.2" />
          </g>
        );

      case "B":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            {/* Wrist */}
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* 4 Straight vertical fingers */}
            <rect x="38" y="16" width="6" height="42" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="44.5" y="13" width="6" height="45" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="51" y="15" width="6" height="43" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="57.5" y="21" width="5.5" height="37" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            {/* Nails */}
            <ellipse cx="41" cy="19" rx="2" ry="2.5" fill="#FFF" />
            <ellipse cx="47.5" cy="16" rx="2" ry="2.5" fill="#FFF" />
            <ellipse cx="54" cy="18" rx="2" ry="2.5" fill="#FFF" />
            <ellipse cx="60" cy="24" rx="2" ry="2.5" fill="#FFF" />
            {/* Palm */}
            <rect x="36" y="46" width="28" height="30" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Thumb tucked in across palm */}
            <path d="M 28 62 C 30 52, 38 48, 50 50 C 52 53, 49 57, 42 58 C 34 60, 30 68, 30 72" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
          </g>
        );

      case "C":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            {/* Wrist */}
            <path d="M 32 76 L 32 92 L 52 92 L 52 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Curved hand forming C */}
            <path
              d="M 32 76 C 26 60, 26 36, 44 24 C 60 14, 76 24, 76 34 C 76 40, 68 40, 64 34 C 54 26, 44 32, 42 46 C 40 60, 52 66, 64 62 C 70 60, 74 65, 72 70 C 66 80, 48 84, 32 76 Z"
              fill="#F6D5B8"
              stroke="#78350F"
              strokeWidth="2.5"
            />
            {/* Finger arc separation lines */}
            <path d="M 36 62 C 44 68, 56 68, 66 63" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        );

      case "D":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            {/* Wrist */}
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index finger straight pointing up */}
            <rect x="42" y="14" width="7" height="42" rx="3.5" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <ellipse cx="45.5" cy="17" rx="2.5" ry="3" fill="#FFF" />
            {/* Middle, ring, pinky curled touching thumb forming circle */}
            <circle cx="56" cy="54" r="14" fill="#E8B595" stroke="#78350F" strokeWidth="2.2" />
            <circle cx="56" cy="54" r="6" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.5" />
            <path d="M 32 64 C 32 52, 44 50, 50 54" stroke="#78350F" strokeWidth="2.5" fill="none" />
          </g>
        );

      case "E":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Palm */}
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Curled fingertips resting on thumb */}
            <rect x="37" y="32" width="6.5" height="18" rx="3.2" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="44" y="30" width="6.5" height="20" rx="3.2" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="51" y="32" width="6.5" height="18" rx="3.2" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="58" y="35" width="6" height="15" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <path d="M 30 56 C 36 50, 56 50, 64 54" stroke="#78350F" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        );

      case "F":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* 3 fingers straight up (middle, ring, pinky) */}
            <rect x="47" y="14" width="6" height="42" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="54" y="16" width="6" height="40" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="61" y="22" width="5.5" height="34" rx="2.8" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            {/* Circle of index & thumb */}
            <circle cx="38" cy="46" r="11" fill="#E8B595" stroke="#78350F" strokeWidth="2.2" />
            <circle cx="38" cy="46" r="4.5" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.5" />
            <rect x="38" y="48" width="26" height="28" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
          </g>
        );

      case "G":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Fist */}
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index pointing horizontal to the left */}
            <path d="M 44 42 L 18 42 C 14 42, 14 48, 18 48 L 44 48" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            {/* Thumb parallel to index */}
            <path d="M 44 52 L 24 52 C 20 52, 20 58, 24 58 L 44 58" fill="#E8B595" stroke="#78350F" strokeWidth="2.2" />
          </g>
        );

      case "H":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="42" y="44" width="26" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Two horizontal fingers pointing left */}
            <path d="M 46 38 L 16 38 C 12 38, 12 44, 16 44 L 46 44" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <path d="M 46 46 L 18 46 C 14 46, 14 52, 18 52 L 46 52" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <path d="M 42 60 C 48 54, 56 56, 60 62" stroke="#78350F" strokeWidth="2.5" fill="none" />
          </g>
        );

      case "I":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="42" width="28" height="34" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="38" y="43" width="7" height="16" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="46" y="43" width="7" height="16" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="54" y="44" width="7" height="15" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <path d="M 28 58 C 34 50, 48 48, 54 54" stroke="#78350F" strokeWidth="2.5" fill="none" />
            {/* Pinky straight up */}
            <rect x="62" y="16" width="6" height="40" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <ellipse cx="65" cy="19" rx="2" ry="2.5" fill="#FFF" />
          </g>
        );

      case "J":
        return (
          <g className={animate ? "animate-wiggle origin-bottom" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="42" width="28" height="34" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 28 58 C 34 50, 48 48, 54 54" stroke="#78350F" strokeWidth="2.5" fill="none" />
            {/* Pinky curved in a J hook motion */}
            <path d="M 64 48 C 64 26, 68 16, 74 16 C 80 16, 78 28, 62 36" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Motion arrow trace */}
            <path d="M 76 18 C 84 26, 78 38, 60 40" stroke="#3B82F6" strokeWidth="2" strokeDasharray="3 3" fill="none" />
            <polygon points="58,40 64,36 64,44" fill="#3B82F6" />
          </g>
        );

      case "K":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index straight up */}
            <rect x="38" y="14" width="6.5" height="42" rx="3.2" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            {/* Middle tilted 45 deg */}
            <path d="M 46 44 L 64 22 C 67 19, 72 23, 69 26 L 52 48" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            {/* Thumb between them */}
            <path d="M 32 64 C 36 50, 48 40, 52 36 C 54 38, 52 44, 46 54" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="36" y="46" width="28" height="30" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
          </g>
        );

      case "L":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index finger straight up */}
            <rect x="38" y="14" width="7" height="42" rx="3.5" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <ellipse cx="41.5" cy="17" rx="2.5" ry="3" fill="#FFF" />
            {/* Thumb pointing 90 deg out */}
            <path d="M 40 60 L 16 60 C 12 60, 12 53, 16 53 L 40 53" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <ellipse cx="18" cy="56.5" rx="3" ry="2.2" fill="#FFF" />
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <circle cx="52" cy="54" r="5" fill="#E8B595" stroke="#78350F" strokeWidth="1.5" />
            <circle cx="58" cy="58" r="4.5" fill="#E8B595" stroke="#78350F" strokeWidth="1.5" />
          </g>
        );

      case "M":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Palm */}
            <rect x="34" y="44" width="32" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* 3 Fingers folded over thumb */}
            <rect x="36" y="36" width="7" height="24" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="44" y="34" width="7" height="26" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="52" y="36" width="7" height="24" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            {/* Thumb peeking under 3 fingers */}
            <circle cx="62" cy="58" r="4.5" fill="#F6D5B8" stroke="#78350F" strokeWidth="1.8" />
          </g>
        );

      case "N":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="34" y="44" width="32" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* 2 Fingers (index, middle) folded over thumb */}
            <rect x="38" y="34" width="7.5" height="26" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="47" y="34" width="7.5" height="26" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            {/* Thumb peeking under 2 fingers */}
            <circle cx="58" cy="56" r="4.5" fill="#F6D5B8" stroke="#78350F" strokeWidth="1.8" />
          </g>
        );

      case "O":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Big O ring formed by all fingers meeting thumb */}
            <circle cx="50" cy="48" r="22" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <circle cx="50" cy="48" r="10" fill="#FEF3C7" stroke="#78350F" strokeWidth="2" />
            <path d="M 50 26 C 54 32, 64 38, 70 48" stroke="#78350F" strokeWidth="1.8" fill="none" />
            <path d="M 30 48 C 36 60, 44 68, 50 70" stroke="#78350F" strokeWidth="1.8" fill="none" />
          </g>
        );

      case "P":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Hand inverted downwards (K pointing down) */}
            <rect x="36" y="40" width="28" height="30" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 42 46 L 24 64 C 20 68, 16 63, 19 60 L 38 42" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <path d="M 48 46 L 40 72 C 38 76, 33 74, 34 70 L 44 44" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <circle cx="54" cy="50" r="5" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
          </g>
        );

      case "Q":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="38" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index and thumb pointing straight down */}
            <path d="M 40 48 L 40 76 C 40 80, 46 80, 46 76 L 46 48" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <path d="M 52 48 L 52 74 C 52 78, 58 78, 58 74 L 58 48" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
          </g>
        );

      case "R":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Crossed fingers: index & middle crossing each other */}
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 42 46 L 54 14 C 56 10, 60 12, 58 16 L 46 46" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <path d="M 50 46 L 38 14 C 36 10, 32 12, 34 16 L 44 46" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <ellipse cx="56" cy="15" rx="2" ry="2.5" fill="#FFF" />
            <ellipse cx="36" cy="15" rx="2" ry="2.5" fill="#FFF" />
          </g>
        );

      case "S":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Tight fist with thumb over fingers in front */}
            <rect x="34" y="40" width="32" height="36" rx="8" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="42" width="6.5" height="16" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="43" y="41" width="6.5" height="17" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="50" y="42" width="6.5" height="16" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            <rect x="57" y="44" width="6.5" height="14" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="1.8" />
            {/* Thumb crossing all fingers across front */}
            <path d="M 28 58 C 34 46, 56 46, 64 56 C 66 60, 58 64, 52 62 C 42 58, 32 64, 28 58 Z" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
          </g>
        );

      case "T":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Fist with thumb poking between index and middle */}
            <rect x="34" y="42" width="32" height="34" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="44" width="7" height="18" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            {/* Thumb poking up between index & middle */}
            <ellipse cx="45" cy="40" rx="4" ry="7" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <ellipse cx="45" cy="37" rx="2" ry="2.5" fill="#FFF" />
            <rect x="49" y="44" width="7" height="18" rx="3.5" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
            <rect x="57" y="46" width="6.5" height="16" rx="3" fill="#E8B595" stroke="#78350F" strokeWidth="2" />
          </g>
        );

      case "U":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index & Middle straight and joined together */}
            <rect x="40" y="14" width="6.5" height="42" rx="3.2" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="47" y="14" width="6.5" height="42" rx="3.2" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <ellipse cx="43.2" cy="17" rx="2" ry="2.8" fill="#FFF" />
            <ellipse cx="50.2" cy="17" rx="2" ry="2.8" fill="#FFF" />
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 30 58 C 36 50, 52 48, 58 56" stroke="#78350F" strokeWidth="2.5" fill="none" />
          </g>
        );

      case "V":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index spread left */}
            <path d="M 42 46 L 30 18 C 28 14, 34 11, 37 15 L 48 44" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            {/* Middle spread right */}
            <path d="M 48 44 L 60 15 C 63 11, 69 14, 67 18 L 54 46" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <ellipse cx="33" cy="16" rx="2.5" ry="2.5" fill="#FFF" />
            <ellipse cx="64" cy="16" rx="2.5" ry="2.5" fill="#FFF" />
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 30 60 C 38 52, 54 52, 60 62" stroke="#78350F" strokeWidth="2.5" fill="none" />
          </g>
        );

      case "W":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Three fingers spread (Index, Middle, Ring) */}
            <path d="M 40 46 L 28 18 C 26 14, 32 11, 35 15 L 44 44" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="45" y="14" width="6" height="40" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <path d="M 52 44 L 62 16 C 65 12, 71 15, 69 19 L 58 46" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <ellipse cx="31" cy="16" rx="2" ry="2.5" fill="#FFF" />
            <ellipse cx="48" cy="16" rx="2" ry="2.5" fill="#FFF" />
            <ellipse cx="66" cy="18" rx="2" ry="2.5" fill="#FFF" />
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 32 60 C 38 54, 52 54, 58 64" stroke="#78350F" strokeWidth="2.5" fill="none" />
          </g>
        );

      case "X":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="42" width="28" height="34" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index bent like a hook */}
            <path d="M 42 46 L 42 28 C 42 22, 54 22, 52 30 C 50 36, 44 38, 44 46" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <path d="M 30 58 C 36 50, 52 50, 58 58" stroke="#78350F" strokeWidth="2.5" fill="none" />
          </g>
        );

      case "Y":
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="42" width="28" height="34" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <circle cx="43" cy="50" r="4" fill="#E8B595" stroke="#78350F" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="4" fill="#E8B595" stroke="#78350F" strokeWidth="1.5" />
            <circle cx="57" cy="52" r="4" fill="#E8B595" stroke="#78350F" strokeWidth="1.5" />
            {/* Thumb extended out to left */}
            <path d="M 38 60 L 14 48 C 10 46, 13 40, 17 42 L 38 52" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            {/* Pinky extended out to right */}
            <path d="M 60 54 L 82 42 C 86 40, 89 46, 85 48 L 60 62" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
          </g>
        );

      case "Z":
        return (
          <g className={animate ? "animate-wiggle origin-bottom" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="44" width="28" height="32" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            {/* Index pointing straight forward drawing Z */}
            <rect x="42" y="14" width="7" height="42" rx="3.5" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.2" />
            <ellipse cx="45.5" cy="17" rx="2.5" ry="3" fill="#FFF" />
            {/* Z Path motion line */}
            <path d="M 22 20 L 40 20 L 24 38 L 42 38" stroke="#3B82F6" strokeWidth="2.5" strokeDasharray="3 3" fill="none" />
            <polygon points="42,35 48,38 42,41" fill="#3B82F6" />
          </g>
        );

      default:
        return (
          <g className={animate ? "animate-gentleWave origin-center" : ""}>
            <path d="M 40 76 L 40 92 L 60 92 L 60 76" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="36" y="38" width="28" height="38" rx="6" fill="#F6D5B8" stroke="#78350F" strokeWidth="2.5" />
            <rect x="38" y="20" width="6.5" height="28" rx="3.2" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="46" y="16" width="6.5" height="32" rx="3.2" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
            <rect x="54" y="22" width="6" height="26" rx="3" fill="#F6D5B8" stroke="#78350F" strokeWidth="2" />
          </g>
        );
    }
  };

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center rounded-2xl transition-all duration-300 ${
        highlight
          ? "bg-yellow-100/90 ring-3 ring-yellow-400 shadow-sm"
          : "bg-amber-50/60 border border-amber-200/80 hover:border-amber-400"
      } p-1.5 ${containerClassName}`}
    >
      <svg
        viewBox="0 0 100 100"
        className={className}
        style={{ filter: "drop-shadow(0px 2px 3px rgba(120, 53, 15, 0.12))" }}
      >
        {/* Soft background glow circle */}
        <circle cx="50" cy="50" r="44" fill="#FEF3C7" opacity="0.6" />
        {renderHandShape()}
      </svg>
      {showLabel && (
        <div className="mt-0.5 flex items-center justify-center gap-1">
          <span className="font-black text-sm text-amber-950 font-mono">{upper}</span>
          <span className="text-[9px] uppercase font-bold text-amber-800 bg-amber-200/80 px-1 py-0.2 rounded-full">
            SIBI
          </span>
        </div>
      )}
    </div>
  );
};
