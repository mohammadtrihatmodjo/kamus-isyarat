import React from "react";

interface MouthShapeSvgProps {
  shapeType: "A" | "I" | "U" | "E" | "O" | "BILABIAL" | "LABIODENTAL" | "ALVEOLAR" | "VELAR" | "SIBILANT" | "OPEN_RELAX";
  title?: string;
  className?: string;
  isSpeaking?: boolean;
}

export const MouthShapeSvg: React.FC<MouthShapeSvgProps> = ({
  shapeType,
  title,
  className = "w-28 h-28",
  isSpeaking = false,
}) => {
  const renderMouthShape = () => {
    switch (shapeType) {
      case "A":
        // Wide open vertical mouth
        return (
          <g>
            {/* Face base oval */}
            <path d="M 20 50 C 20 25, 80 25, 80 50 C 80 75, 20 75, 20 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Open mouth cavity */}
            <ellipse cx="50" cy="52" rx="22" ry="18" fill="#881337" stroke="#E11D48" strokeWidth="2.5" />
            {/* Upper teeth */}
            <path d="M 32 42 Q 50 44 68 42 L 66 47 Q 50 48 34 47 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            {/* Lower tongue relaxing on floor */}
            <path d="M 36 60 Q 50 54 64 60 Q 50 68 36 60 Z" fill="#FB7185" stroke="#E11D48" strokeWidth="1.5" />
            {/* Lips contour */}
            <path d="M 26 50 Q 50 30 74 50 Q 50 72 26 50 Z" fill="none" stroke="#BE123C" strokeWidth="4" strokeLinecap="round" />
            {/* Open vertical arrow indicator */}
            <line x1="50" y1="20" x2="50" y2="28" stroke="#0284C7" strokeWidth="2.5" markerEnd="url(#arrow-down)" />
            <line x1="50" y1="80" x2="50" y2="72" stroke="#0284C7" strokeWidth="2.5" markerEnd="url(#arrow-up)" />
          </g>
        );

      case "I":
        // Wide smiling horizontal lips with teeth showing
        return (
          <g>
            <path d="M 15 50 C 15 32, 85 32, 85 50 C 85 68, 15 68, 15 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Smiling mouth cavity */}
            <path d="M 22 50 Q 50 42 78 50 Q 50 62 22 50 Z" fill="#881337" stroke="#E11D48" strokeWidth="2" />
            {/* Teeth visible top & bottom together */}
            <path d="M 28 47 Q 50 45 72 47 L 70 54 Q 50 55 30 54 Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="50" y1="46" x2="50" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="40" y1="47" x2="40" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="60" y1="47" x2="60" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            {/* Lips smiling shape */}
            <path d="M 20 50 Q 50 34 80 50 Q 50 66 20 50 Z" fill="none" stroke="#BE123C" strokeWidth="4.5" strokeLinecap="round" />
            {/* Horizontal arrows pulling sides */}
            <line x1="12" y1="50" x2="20" y2="50" stroke="#0284C7" strokeWidth="2.5" />
            <line x1="88" y1="50" x2="80" y2="50" stroke="#0284C7" strokeWidth="2.5" />
          </g>
        );

      case "U":
        // Rounded forward protruding lips (puckered / whistling)
        return (
          <g>
            <circle cx="50" cy="50" r="32" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Protruding lips outer cushion */}
            <ellipse cx="50" cy="50" rx="19" ry="17" fill="#FDA4AF" stroke="#BE123C" strokeWidth="3" />
            {/* Small circular opening */}
            <circle cx="50" cy="50" r="7.5" fill="#4C0519" stroke="#E11D48" strokeWidth="2" />
            {/* Lip puckering wrinkles */}
            <line x1="50" y1="33" x2="50" y2="40" stroke="#BE123C" strokeWidth="2" strokeLinecap="round" />
            <line x1="50" y1="67" x2="50" y2="60" stroke="#BE123C" strokeWidth="2" strokeLinecap="round" />
            <line x1="33" y1="50" x2="40" y2="50" stroke="#BE123C" strokeWidth="2" strokeLinecap="round" />
            <line x1="67" y1="50" x2="60" y2="50" stroke="#BE123C" strokeWidth="2" strokeLinecap="round" />
            {/* Airflow waves blowing forward */}
            <path d="M 64 45 Q 74 48 82 45" stroke="#0284C7" strokeWidth="2" fill="none" />
            <path d="M 64 55 Q 74 52 82 55" stroke="#0284C7" strokeWidth="2" fill="none" />
          </g>
        );

      case "E":
        // Semi-open neutral mouth
        return (
          <g>
            <path d="M 18 50 C 18 28, 82 28, 82 50 C 82 72, 18 72, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Semi open mouth cavity */}
            <ellipse cx="50" cy="50" rx="20" ry="11" fill="#881337" stroke="#E11D48" strokeWidth="2" />
            {/* Upper and lower teeth barely apart */}
            <path d="M 34 43 Q 50 44 66 43 L 64 46 Q 50 47 36 46 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <path d="M 36 55 Q 50 54 64 55 L 63 57 Q 50 56 37 57 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            {/* Lips */}
            <path d="M 24 50 Q 50 36 76 50 Q 50 64 24 50 Z" fill="none" stroke="#BE123C" strokeWidth="4" strokeLinecap="round" />
          </g>
        );

      case "O":
        // Big round circular mouth
        return (
          <g>
            <circle cx="50" cy="50" r="34" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Large circular cavity */}
            <ellipse cx="50" cy="50" rx="16" ry="20" fill="#881337" stroke="#BE123C" strokeWidth="4" />
            {/* Inside depth gradient look */}
            <ellipse cx="50" cy="52" rx="10" ry="14" fill="#4C0519" />
            {/* Circular round arrow */}
            <path d="M 26 50 A 24 24 0 0 1 74 50" stroke="#0284C7" strokeWidth="2" fill="none" strokeDasharray="3,3" />
          </g>
        );

      case "BILABIAL":
        // Closed tight lips (B, P, M)
        return (
          <g>
            <path d="M 18 50 C 18 30, 82 30, 82 50 C 82 70, 18 70, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Closed lips pressed together */}
            <path d="M 22 50 Q 50 40 78 50" stroke="#9F1239" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M 26 47 Q 50 38 74 47 Q 50 49 26 47 Z" fill="#FDA4AF" />
            <path d="M 26 53 Q 50 51 74 53 Q 50 62 26 53 Z" fill="#FB7185" />
            {/* Compression arrows pointing inwards */}
            <line x1="50" y1="28" x2="50" y2="38" stroke="#E11D48" strokeWidth="2.5" />
            <line x1="50" y1="72" x2="50" y2="62" stroke="#E11D48" strokeWidth="2.5" />
          </g>
        );

      case "LABIODENTAL":
        // Upper teeth resting on lower lip (F, V)
        return (
          <g>
            <path d="M 18 50 C 18 30, 82 30, 82 50 C 82 70, 18 70, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Upper lip raised slightly */}
            <path d="M 24 45 Q 50 36 76 45" stroke="#BE123C" strokeWidth="4" strokeLinecap="round" fill="none" />
            {/* Prominent upper front teeth */}
            <rect x="42" y="44" width="7" height="9" rx="1.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
            <rect x="51" y="44" width="7" height="9" rx="1.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
            {/* Lower lip curving under teeth */}
            <path d="M 30 54 Q 50 58 70 54 Q 50 68 30 54 Z" fill="#FB7185" stroke="#BE123C" strokeWidth="3" />
            {/* Air flow indicator */}
            <path d="M 50 55 L 50 66" stroke="#0284C7" strokeWidth="2" strokeDasharray="2,2" />
          </g>
        );

      case "ALVEOLAR":
        // Tongue tip touching upper gum / teeth ridge (T, D, N, L, R)
        return (
          <g>
            <path d="M 18 50 C 18 30, 82 30, 82 50 C 82 70, 18 70, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            <ellipse cx="50" cy="52" rx="22" ry="14" fill="#881337" stroke="#BE123C" strokeWidth="2" />
            {/* Upper teeth */}
            <path d="M 34 44 Q 50 46 66 44 L 64 48 Q 50 49 36 48 Z" fill="#FFFFFF" />
            {/* Tongue lifted up reaching upper teeth */}
            <path d="M 38 60 C 42 46, 58 46, 62 60 C 52 56, 46 56, 38 60 Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="2" />
            {/* Tap vibration star */}
            <circle cx="50" cy="46" r="3" fill="#FACC15" />
            <path d="M 22 50 Q 50 36 78 50 Q 50 66 22 50 Z" fill="none" stroke="#BE123C" strokeWidth="4" />
          </g>
        );

      case "VELAR":
        // Back of tongue raised towards soft palate (K, G, NG)
        return (
          <g>
            <path d="M 18 50 C 18 30, 82 30, 82 50 C 82 70, 18 70, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            <ellipse cx="50" cy="50" rx="22" ry="15" fill="#881337" stroke="#BE123C" strokeWidth="2" />
            {/* Tongue body raised high at the back */}
            <path d="M 34 60 C 44 48, 56 48, 66 60 Q 50 64 34 60 Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="2" />
            {/* Throat vibration icon */}
            <path d="M 44 38 Q 50 42 56 38" stroke="#F59E0B" strokeWidth="2.5" fill="none" />
            <path d="M 22 50 Q 50 34 78 50 Q 50 66 22 50 Z" fill="none" stroke="#BE123C" strokeWidth="4" />
          </g>
        );

      case "SIBILANT":
        // Teeth close together with hissing air stream (S, C, Z)
        return (
          <g>
            <path d="M 18 50 C 18 30, 82 30, 82 50 C 82 70, 18 70, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            {/* Almost closed mouth showing clenched teeth */}
            <ellipse cx="50" cy="50" rx="22" ry="8" fill="#881337" />
            <rect x="30" y="46" width="40" height="8" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
            {/* Vertical tooth lines */}
            <line x1="38" y1="46" x2="38" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="46" y1="46" x2="46" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="54" y1="46" x2="54" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            <line x1="62" y1="46" x2="62" y2="54" stroke="#CBD5E1" strokeWidth="1" />
            {/* Wind hiss streams */}
            <path d="M 72 48 Q 80 46 88 50" stroke="#0284C7" strokeWidth="2" fill="none" />
            <path d="M 72 52 Q 80 54 88 50" stroke="#0284C7" strokeWidth="2" fill="none" />
            <path d="M 20 50 Q 50 36 80 50 Q 50 64 20 50 Z" fill="none" stroke="#BE123C" strokeWidth="4" />
          </g>
        );

      default:
        // Open Relaxed (H)
        return (
          <g>
            <path d="M 18 50 C 18 30, 82 30, 82 50 C 82 70, 18 70, 18 50 Z" fill="#FFE4D6" stroke="#B45309" strokeWidth="2" />
            <ellipse cx="50" cy="50" rx="20" ry="14" fill="#881337" stroke="#BE123C" strokeWidth="2" />
            <path d="M 22 50 Q 50 34 78 50 Q 50 66 22 50 Z" fill="none" stroke="#BE123C" strokeWidth="4" />
          </g>
        );
    }
  };

  return (
    <div className="relative inline-flex flex-col items-center justify-center p-2 rounded-2xl bg-rose-50/80 border-2 border-rose-200">
      <div className={`relative ${isSpeaking ? "animate-pulse" : ""}`}>
        <svg viewBox="0 0 100 100" className={className} style={{ filter: "drop-shadow(0px 2px 4px rgba(190, 18, 60, 0.15))" }}>
          <defs>
            <marker id="arrow-down" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#0284C7" />
            </marker>
            <marker id="arrow-up" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#0284C7" />
            </marker>
          </defs>
          {renderMouthShape()}
        </svg>
        {isSpeaking && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
          </span>
        )}
      </div>
      {title && (
        <span className="mt-1 text-[11px] font-bold text-rose-900 text-center leading-tight max-w-[110px]">
          {title}
        </span>
      )}
    </div>
  );
};
