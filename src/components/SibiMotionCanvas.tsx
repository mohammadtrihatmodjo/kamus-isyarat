import React, { useRef, useEffect } from "react";

interface SibiMotionCanvasProps {
  gesturePreset?: string;
  word: string;
  syllables?: string;
  isPlaying?: boolean;
  speed?: number; // 0.5, 0.75, 1.0
  isMirrored?: boolean;
  className?: string;
}

export const SibiMotionCanvas: React.FC<SibiMotionCanvasProps> = ({
  gesturePreset = "pointing_chest",
  word,
  syllables = "",
  isPlaying = true,
  speed = 1.0,
  isMirrored = false,
  className = "w-full h-full",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTimestamp = performance.now();

    const render = (now: number) => {
      const delta = (now - lastTimestamp) / 1000;
      lastTimestamp = now;

      if (isPlaying) {
        timeRef.current += delta * speed;
      }
      const t = timeRef.current;

      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // Background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#0F172A"); // dark slate
      bgGrad.addColorStop(1, "#1E293B");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Grid / studio floor lines
      ctx.strokeStyle = "rgba(59, 130, 246, 0.12)";
      ctx.lineWidth = 1;
      for (let y = height * 0.7; y < height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.save();

      // Mirror transform if enabled
      if (isMirrored) {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      }

      // Center coordinates
      const cx = width / 2;
      const cy = height * 0.42;

      // Subtle breathing motion
      const breath = Math.sin(t * 2) * 2;

      // 1. TORSO / BODY
      ctx.fillStyle = "#3B82F6"; // vibrant blue shirt
      ctx.beginPath();
      ctx.ellipse(cx, cy + 130 + breath, 75, 80, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shirt collar
      ctx.fillStyle = "#1D4ED8";
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy + 55 + breath);
      ctx.lineTo(cx, cy + 85 + breath);
      ctx.lineTo(cx + 24, cy + 55 + breath);
      ctx.closePath();
      ctx.fill();

      // 2. NECK
      ctx.fillStyle = "#FBCFE8"; // skin tone
      ctx.fillRect(cx - 16, cy + 40 + breath, 32, 25);

      // 3. HEAD & FACE
      ctx.fillStyle = "#FDE047"; // gentle warm skin
      ctx.beginPath();
      ctx.ellipse(cx, cy + breath, 48, 54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#CA8A04";
      ctx.stroke();

      // Hair
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.arc(cx, cy - 14 + breath, 50, Math.PI * 0.8, Math.PI * 2.2);
      ctx.closePath();
      ctx.fill();

      // Eyes with blinking
      const blink = Math.sin(t * 1.5) > 0.95;
      ctx.fillStyle = "#0F172A";
      if (blink) {
        // closed eye slit
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 2 + breath);
        ctx.lineTo(cx - 10, cy - 2 + breath);
        ctx.moveTo(cx + 10, cy - 2 + breath);
        ctx.lineTo(cx + 22, cy - 2 + breath);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - 16, cy - 4 + breath, 5, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 4 + breath, 5, 0, Math.PI * 2);
        ctx.fill();
        // eye reflections
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(cx - 18, cy - 6 + breath, 1.8, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy - 6 + breath, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Friendly smile / mouth articulation in sync with syllables
      const mouthCycle = Math.abs(Math.sin(t * 4));
      ctx.fillStyle = "#BE123C"; // red mouth
      ctx.beginPath();
      const mouthOpenH = 3 + mouthCycle * 8;
      ctx.ellipse(cx, cy + 22 + breath, 14, mouthOpenH, 0, 0, Math.PI * 2);
      ctx.fill();
      // white teeth peek
      if (mouthOpenH > 6) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(cx - 7, cy + 18 + breath, 14, 3);
      }

      // Rosy cheeks
      ctx.fillStyle = "rgba(244, 63, 94, 0.35)";
      ctx.beginPath();
      ctx.arc(cx - 28, cy + 12 + breath, 8, 0, Math.PI * 2);
      ctx.arc(cx + 28, cy + 12 + breath, 8, 0, Math.PI * 2);
      ctx.fill();

      // 4. ARMS & HAND MOVEMENTS ACCORDING TO GESTURE PRESET
      drawGestureMotion(ctx, cx, cy + breath, t, gesturePreset, width, height);

      ctx.restore();

      // 5. OVERLAY MOTION VECTORS / ARROWS & SYLLABLE HIGHLIGHT
      drawMotionGuides(ctx, width, height, t, gesturePreset, word, syllables, isMirrored);

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [gesturePreset, word, syllables, isPlaying, speed, isMirrored]);

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={360}
      className={`rounded-2xl block bg-slate-900 shadow-inner select-none ${className}`}
    />
  );
};

// ==================== GESTURE DRAWING ENGINE ====================

function drawGestureMotion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  preset: string,
  width: number,
  height: number
) {
  const shoulderL = { x: cx - 55, y: cy + 75 };
  const shoulderR = { x: cx + 55, y: cy + 75 };

  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#FDE047"; // warm skin tone arms

  switch (preset) {
    case "pointing_chest": {
      // SAYA - Right hand points towards chest, rhythmically taps
      const tap = Math.sin(t * 3.5) * 8;
      const handR = { x: cx - 5, y: cy + 95 + tap };
      const elbowR = { x: cx + 55, y: cy + 110 };

      // Left arm relaxed
      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 70, cy + 130);
      ctx.stroke();

      // Right arm moving to chest
      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.quadraticCurveTo(elbowR.x, elbowR.y, handR.x, handR.y);
      ctx.stroke();

      // Draw pointing hand
      drawHandShape(ctx, handR.x, handR.y, "point_left", t);
      break;
    }

    case "pointing_forward": {
      // KAMU - Right hand points towards the camera / viewer
      const reach = Math.sin(t * 3) * 12;
      const handR = { x: cx + 25, y: cy + 50 - reach };

      // Left arm relaxed
      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 70, cy + 130);
      ctx.stroke();

      // Right arm forward
      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 60, cy + 80);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      drawHandShape(ctx, handR.x, handR.y, "point_forward", t);
      break;
    }

    case "hand_to_mouth": {
      // MAKAN - Right hand cups towards mouth 2 times
      const cycle = Math.abs(Math.sin(t * 3.2));
      const handR = { x: cx + 10, y: cy + 26 + (1 - cycle) * 35 };

      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 70, cy + 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 65, cy + 85);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      drawHandShape(ctx, handR.x, handR.y, "cup_fingers", t);
      break;
    }

    case "tilt_cup": {
      // MINUM - Right hand holds cup, tilts toward mouth
      const tilt = Math.sin(t * 2.8);
      const handR = { x: cx + 18, y: cy + 28 - tilt * 6 };

      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 70, cy + 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 65, cy + 80);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      // Cup prop in hand
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(handR.x - 8, handR.y - 12, 16, 22);
      drawHandShape(ctx, handR.x, handR.y, "c_hand", t);
      break;
    }

    case "open_book_palms": {
      // BUKU - Both palms start joined together then open like pages of a book
      const openProgress = (Math.sin(t * 2.5) + 1) / 2;
      const angle = openProgress * 0.65;

      const handL = { x: cx - 18 - openProgress * 30, y: cy + 95 };
      const handR = { x: cx + 18 + openProgress * 30, y: cy + 95 };

      // Left arm
      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 60, cy + 115);
      ctx.lineTo(handL.x, handL.y);
      ctx.stroke();

      // Right arm
      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 60, cy + 115);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      // Book prop palms
      drawHandShape(ctx, handL.x, handL.y, "open_palm_left", t);
      drawHandShape(ctx, handR.x, handR.y, "open_palm_right", t);
      break;
    }

    case "roof_shape": {
      // RUMAH - Both flat hands touch at fingertips forming triangle roof
      const pulse = Math.sin(t * 3) * 4;
      const apex = { x: cx, y: cy + 45 + pulse };

      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 45, cy + 90);
      ctx.lineTo(apex.x - 8, apex.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 45, cy + 90);
      ctx.lineTo(apex.x + 8, apex.y);
      ctx.stroke();

      // Roof angle palms
      drawHandShape(ctx, apex.x - 12, apex.y, "roof_left", t);
      drawHandShape(ctx, apex.x + 12, apex.y, "roof_right", t);
      break;
    }

    case "write_on_palm": {
      // MENULIS - Right hand scribbles on flat left palm
      const scribble = Math.sin(t * 6) * 12;
      const handL = { x: cx - 25, y: cy + 100 };
      const handR = { x: cx - 25 + scribble, y: cy + 96 };

      // Left palm base
      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 60, cy + 110);
      ctx.lineTo(handL.x, handL.y);
      ctx.stroke();

      // Right writing hand
      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 40, cy + 110);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      drawHandShape(ctx, handL.x, handL.y, "flat_palm_up", t);
      drawHandShape(ctx, handR.x, handR.y, "pen_grip", t);
      break;
    }

    case "touch_chin_cheek": {
      // IBU - Open thumb touches chin/cheek
      const tap = Math.sin(t * 3) * 4;
      const handR = { x: cx + 28, y: cy + 25 + tap };

      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 70, cy + 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 65, cy + 70);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      drawHandShape(ctx, handR.x, handR.y, "thumb_touch", t);
      break;
    }

    case "touch_forehead": {
      // AYAH - Thumb touches forehead
      const tap = Math.sin(t * 3) * 4;
      const handR = { x: cx + 28, y: cy - 20 + tap };

      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 70, cy + 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 65, cy + 40);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      drawHandShape(ctx, handR.x, handR.y, "thumb_touch", t);
      break;
    }

    default: {
      // Rhythmic universal sign movement
      const wave = Math.sin(t * 3) * 16;
      const handR = { x: cx + 35, y: cy + 70 + wave };
      const handL = { x: cx - 35, y: cy + 70 - wave };

      ctx.beginPath();
      ctx.moveTo(shoulderL.x, shoulderL.y);
      ctx.lineTo(cx - 55, cy + 105);
      ctx.lineTo(handL.x, handL.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shoulderR.x, shoulderR.y);
      ctx.lineTo(cx + 55, cy + 105);
      ctx.lineTo(handR.x, handR.y);
      ctx.stroke();

      drawHandShape(ctx, handL.x, handL.y, "open_palm_left", t);
      drawHandShape(ctx, handR.x, handR.y, "open_palm_right", t);
      break;
    }
  }
}

function drawHandShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: string,
  t: number
) {
  ctx.save();
  ctx.fillStyle = "#FDE047";
  ctx.strokeStyle = "#CA8A04";
  ctx.lineWidth = 2;

  switch (type) {
    case "point_left":
      // Index pointing left
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 18, y);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#FDE047";
      ctx.stroke();
      break;

    case "point_forward":
      // Index forward
      ctx.beginPath();
      ctx.ellipse(x, y, 12, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#EAB308";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "cup_fingers":
      // Cupped hand
      ctx.beginPath();
      ctx.arc(x, y, 12, Math.PI * 0.2, Math.PI * 1.8);
      ctx.fillStyle = "#FDE047";
      ctx.fill();
      ctx.stroke();
      break;

    case "c_hand":
      ctx.beginPath();
      ctx.arc(x, y, 14, Math.PI * 0.4, Math.PI * 1.6);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#FDE047";
      ctx.stroke();
      break;

    case "roof_left":
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 16);
      ctx.lineTo(x, y);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#FDE047";
      ctx.stroke();
      break;

    case "roof_right":
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 16);
      ctx.lineTo(x, y);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#FDE047";
      ctx.stroke();
      break;

    default:
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function drawMotionGuides(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  preset: string,
  word: string,
  syllables: string,
  isMirrored: boolean
) {
  // Glow motion circle near primary movement
  const pulse = (Math.sin(t * 4) + 1) / 2;

  ctx.save();
  ctx.strokeStyle = `rgba(250, 204, 21, ${0.4 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);

  // Motion arrow / arc based on preset
  if (preset === "pointing_chest") {
    drawArrow(ctx, width * 0.65, height * 0.45, width * 0.52, height * 0.48);
  } else if (preset === "hand_to_mouth") {
    drawArrow(ctx, width * 0.58, height * 0.55, width * 0.52, height * 0.44);
  } else if (preset === "open_book_palms") {
    drawArrow(ctx, width * 0.48, height * 0.62, width * 0.35, height * 0.62);
    drawArrow(ctx, width * 0.52, height * 0.62, width * 0.65, height * 0.62);
  } else if (preset === "roof_shape") {
    drawArrow(ctx, width * 0.38, height * 0.55, width * 0.48, height * 0.46);
    drawArrow(ctx, width * 0.62, height * 0.55, width * 0.52, height * 0.46);
  }

  ctx.restore();

  // Top-left live video indicator
  ctx.fillStyle = "#EF4444";
  ctx.beginPath();
  ctx.arc(22, 22, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText("VIDEO GERAK SIBI", 36, 26);

  if (isMirrored) {
    ctx.fillStyle = "#93C5FD";
    ctx.fillText("🪞 MODE CERMIN", width - 115, 26);
  }

  // Bottom subtitle banner with syllables
  const bannerY = height - 42;
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(10, bannerY, width - 20, 34);
  ctx.strokeStyle = "rgba(59, 130, 246, 0.4)";
  ctx.strokeRect(10, bannerY, width - 20, 34);

  // Text
  ctx.fillStyle = "#FACC15"; // yellow
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(word, width / 2, bannerY + 22);

  if (syllables) {
    ctx.fillStyle = "#94A3B8";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`(${syllables})`, width - 25, bannerY + 22);
  }
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
) {
  const headLen = 9;
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.lineTo(
    toX - headLen * Math.cos(angle - Math.PI / 6),
    toY - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - headLen * Math.cos(angle + Math.PI / 6),
    toY - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
}
