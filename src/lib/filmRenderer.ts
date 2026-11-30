import {
  BeatAudioClip,
  CharacterEmotion,
  CharacterProp,
  CharacterSpec,
  SceneConfig,
  StoryboardBeat,
  VisualStyle,
} from '../types';
import { cleanSubtitleText } from './textUtils';

export interface RenderFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  beat: StoryboardBeat;
  scene: SceneConfig;
  beatProgress: number; // 0 to 1 within this beat
  globalTimeSec: number; // 0 to 30
  mouthOpenChar1: number; // 0 to 1
  mouthOpenChar2: number; // 0 to 1
  koreanSubAlpha?: number; // 0 to 1 smooth fade for Korean translation
  reserveKoreanSlot?: boolean; // keeps primary subtitle height stable
  hideCanvasSubtitles?: boolean;
  styleTextureImg?: HTMLImageElement | null;
}

function quantizeTimeForStyle(t: number, style: VisualStyle): number {
  if (style === 'clay') {
    // Authentic stop-motion 10fps cadence
    return Math.floor(t * 10) / 10;
  }
  return t;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawEnvironment(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: SceneConfig,
  style: VisualStyle,
  t: number
) {
  // Base calm background gradient per style
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (style === 'clay') {
    grad.addColorStop(0, '#F6EFE6');
    grad.addColorStop(0.68, '#EAE0D2');
    grad.addColorStop(1, '#D3C3AE');
  } else if (style === 'watercolor') {
    grad.addColorStop(0, '#FBF9F4');
    grad.addColorStop(0.68, '#EEF2E9');
    grad.addColorStop(1, '#DFE4D6');
  } else if (style === 'live-action style') {
    grad.addColorStop(0, '#F1EEE8');
    grad.addColorStop(0.65, '#E4DFD5');
    grad.addColorStop(1, '#C9C2B6');
  } else {
    grad.addColorStop(0, '#F9F6EE');
    grad.addColorStop(0.68, '#EFECE2');
    grad.addColorStop(1, '#DFD9C9');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const floorY = height * 0.72;
  const env = scene.environmentType;

  if (env === 'campus_park') {
    // Sky + soft hills + sunlit bench
    const sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, style === 'clay' ? '#CFE3E8' : '#DAEBF0');
    sky.addColorStop(1, '#F5F2E8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, floorY);

    // Distant trees
    ctx.fillStyle = style === 'watercolor' ? 'rgba(130, 165, 138, 0.55)' : '#9AB8A2';
    for (let i = 0; i < 6; i++) {
      const cx = (i * 250 + 80) % (width + 120);
      ctx.beginPath();
      ctx.arc(cx, floorY - 70, 95, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lawn + path
    ctx.fillStyle = style === 'clay' ? '#A6BF9E' : '#B7CEAF';
    ctx.fillRect(0, floorY, width, height - floorY);
    ctx.fillStyle = '#E5DEC9';
    ctx.fillRect(0, floorY + 38, width, height - floorY - 38);

    // Campus wooden bench
    ctx.fillStyle = '#9D7B5A';
    drawRoundedRect(ctx, width * 0.68, floorY - 38, 220, 16, 4);
    ctx.fill();
    ctx.fillRect(width * 0.68 + 18, floorY - 22, 12, 34);
    ctx.fillRect(width * 0.68 + 190, floorY - 22, 12, 34);
  } else if (env === 'cafe') {
    // Cozy campus cafe interior
    ctx.fillStyle = '#E8DFD1';
    ctx.fillRect(0, 0, width, floorY);
    // Large sunny window
    ctx.fillStyle = '#F7FBF8';
    drawRoundedRect(ctx, width * 0.08, height * 0.1, width * 0.36, height * 0.42, 10);
    ctx.fill();
    ctx.strokeStyle = '#9E8872';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Menu board & shelves
    ctx.fillStyle = '#4B5B53';
    drawRoundedRect(ctx, width * 0.54, height * 0.12, width * 0.34, height * 0.28, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(width * 0.58, height * 0.19, 140, 6);
    ctx.fillRect(width * 0.58, height * 0.25, 190, 6);
    ctx.fillRect(width * 0.58, height * 0.31, 110, 6);

    // Wood floor
    ctx.fillStyle = '#D5C3AA';
    ctx.fillRect(0, floorY, width, height - floorY);
  } else if (env === 'library') {
    // Quiet library shelves + warm lamp light
    ctx.fillStyle = '#EDE8DC';
    ctx.fillRect(0, 0, width, floorY);

    // Tall bookshelves
    for (let s = 0; s < 2; s++) {
      const bx = s === 0 ? width * 0.06 : width * 0.72;
      ctx.fillStyle = '#9C7E63';
      drawRoundedRect(ctx, bx, height * 0.1, 220, floorY - height * 0.1, 6);
      ctx.fill();
      for (let shelf = 0; shelf < 4; shelf++) {
        const sy = height * 0.16 + shelf * 88;
        ctx.fillStyle = '#7C6149';
        ctx.fillRect(bx + 12, sy + 50, 196, 8);
        const bookPalette = ['#6EA393', '#C98A7C', '#7C93A6', '#D6B97A', '#88997E'];
        for (let b = 0; b < 8; b++) {
          ctx.fillStyle = bookPalette[(b + shelf) % bookPalette.length];
          ctx.fillRect(bx + 18 + b * 23, sy + 6, 17, 44);
        }
      }
    }

    // Center tall window
    ctx.fillStyle = '#F6FAF7';
    drawRoundedRect(ctx, width * 0.32, height * 0.08, width * 0.34, height * 0.48, 8);
    ctx.fill();
    ctx.strokeStyle = '#8C745D';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Floor
    ctx.fillStyle = '#CFC7B6';
    ctx.fillRect(0, floorY, width, height - floorY);
  } else {
    // Default: University classroom & hallway
    // Warm sunlit wall + wainscot
    ctx.fillStyle = style === 'clay' ? '#EFE7DA' : '#F4EFE4';
    ctx.fillRect(0, 0, width, floorY);

    ctx.fillStyle = style === 'clay' ? '#CBBAA6' : '#DCE3D9';
    ctx.fillRect(0, floorY - 95, width, 95);
    ctx.fillStyle = '#C4BAA8';
    ctx.fillRect(0, floorY - 98, width, 4);

    // Classroom oak door on left
    ctx.fillStyle = '#B8946E';
    drawRoundedRect(ctx, width * 0.1, height * 0.14, 156, floorY - height * 0.14, 6);
    ctx.fill();
    ctx.strokeStyle = '#8A6B4C';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Door frosted window
    ctx.fillStyle = '#E8F0EE';
    drawRoundedRect(ctx, width * 0.1 + 28, height * 0.19, 100, 110, 4);
    ctx.fill();
    // Brass doorknob
    ctx.fillStyle = '#D6B56A';
    ctx.beginPath();
    ctx.arc(width * 0.1 + 134, floorY - 125, 7, 0, Math.PI * 2);
    ctx.fill();

    // Notice board on center-left
    ctx.fillStyle = '#D5BC9B';
    drawRoundedRect(ctx, width * 0.31, height * 0.18, 170, 115, 4);
    ctx.fill();
    ctx.strokeStyle = '#9C7F5E';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(width * 0.31 + 18, height * 0.18 + 18, 52, 62);
    ctx.fillStyle = '#E3EFEA';
    ctx.fillRect(width * 0.31 + 84, height * 0.18 + 24, 64, 52);

    // Tall sunny hallway windows on right
    for (let w = 0; w < 2; w++) {
      const wx = width * 0.56 + w * 215;
      ctx.fillStyle = '#F7FBF9';
      drawRoundedRect(ctx, wx, height * 0.1, 175, 290, 8);
      ctx.fill();
      ctx.strokeStyle = '#B39878';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + 87.5, height * 0.1);
      ctx.lineTo(wx + 87.5, height * 0.1 + 290);
      ctx.moveTo(wx, height * 0.1 + 145);
      ctx.lineTo(wx + 175, height * 0.1 + 145);
      ctx.stroke();
    }

    // Floor + sunlight beams
    ctx.fillStyle = style === 'clay' ? '#C7B8A5' : '#DDD6C7';
    ctx.fillRect(0, floorY, width, height - floorY);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 249, 224, 0.38)';
    ctx.beginPath();
    ctx.moveTo(width * 0.56, floorY);
    ctx.lineTo(width * 0.94, floorY);
    ctx.lineTo(width * 0.84, height);
    ctx.lineTo(width * 0.42, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Style atmospheric overlays
  if (style === 'watercolor') {
    ctx.save();
    ctx.fillStyle = 'rgba(248, 244, 232, 0.14)';
    for (let i = 0; i < 18; i++) {
      const rx = ((i * 193) % width);
      const ry = ((i * 137) % height);
      ctx.beginPath();
      ctx.arc(rx, ry, 70 + (i % 3) * 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (style === 'live-action style') {
    // Soft bokeh circles in sunlit areas
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const bx = width * 0.55 + Math.sin(t * 0.4 + i) * 30 + i * 55;
      const by = height * 0.18 + (i % 3) * 65;
      ctx.fillStyle = 'rgba(255, 248, 225, 0.28)';
      ctx.beginPath();
      ctx.arc(bx, by, 18 + (i % 3) * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: CharacterProp,
  handX: number,
  handY: number,
  style: VisualStyle
) {
  if (prop === 'none') return;
  ctx.save();
  ctx.translate(handX, handY);
  const strokeColor = style === 'clay' ? '#5C4F45' : '#2C312E';
  ctx.lineWidth = style === '2D animation' ? 2.5 : 1.8;
  ctx.strokeStyle = strokeColor;

  if (prop === 'cue_cards') {
    ctx.rotate(-0.18);
    ctx.fillStyle = '#FFFDF7';
    drawRoundedRect(ctx, -18, -24, 36, 46, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9BA8A2';
    ctx.fillRect(-11, -14, 22, 3);
    ctx.fillRect(-11, -5, 18, 3);
    ctx.fillRect(-11, 4, 20, 3);
  } else if (prop === 'tablet') {
    ctx.rotate(0.1);
    ctx.fillStyle = '#3B4248';
    drawRoundedRect(ctx, -26, -34, 52, 68, 6);
    ctx.fill();
    ctx.fillStyle = '#E8F2EE';
    drawRoundedRect(ctx, -21, -28, 42, 54, 3);
    ctx.fill();
    // Mini slide chart inside tablet
    ctx.fillStyle = '#2D6A5B';
    ctx.fillRect(-14, -18, 28, 6);
    ctx.fillStyle = '#89B5A8';
    ctx.fillRect(-14, -6, 12, 16);
    ctx.fillStyle = '#D9B166';
    ctx.fillRect(2, -10, 12, 20);
  } else if (prop === 'laptop') {
    ctx.fillStyle = '#AEB7BD';
    drawRoundedRect(ctx, -28, -18, 56, 36, 4);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'notebook') {
    ctx.fillStyle = '#739C8F';
    drawRoundedRect(ctx, -20, -26, 40, 52, 4);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'coffee_cup') {
    ctx.fillStyle = '#F7F3EA';
    drawRoundedRect(ctx, -12, -18, 24, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9C7B5C';
    ctx.fillRect(-12, -4, 24, 10);
  }
  ctx.restore();
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  char: CharacterSpec,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  emotion: CharacterEmotion,
  mouthOpen: number,
  blink: boolean,
  bobY: number,
  armGesture: number,
  prop: CharacterProp,
  style: VisualStyle
) {
  ctx.save();
  ctx.translate(x, y + bobY);
  ctx.scale(scale, scale);

  const outlineColor =
    style === 'watercolor'
      ? '#4A433C'
      : style === 'clay'
      ? 'rgba(70, 58, 50, 0.25)'
      : style === 'live-action style'
      ? 'rgba(40, 36, 32, 0.35)'
      : '#2A2F2C';
  const strokeW = style === 'clay' ? 1.5 : style === '2D animation' ? 3 : 2.2;

  // Soft floor shadow
  ctx.fillStyle = 'rgba(45, 52, 48, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 185, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / bottom
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = strokeW;
  if (char.hairStyle === 'shoulder_bob' || char.hairStyle === 'wavy_long') {
    // Skirt + legs
    ctx.fillStyle = '#F3D6C1';
    drawRoundedRect(ctx, -22, 118, 16, 58, 6);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 6, 118, 16, 58, 6);
    ctx.fill();
    ctx.stroke();

    // Shoes
    ctx.fillStyle = '#4A4947';
    drawRoundedRect(ctx, -25, 170, 22, 12, 5);
    ctx.fill();
    drawRoundedRect(ctx, 4, 170, 22, 12, 5);
    ctx.fill();

    // Skirt
    ctx.fillStyle = char.bottomColor;
    ctx.beginPath();
    ctx.moveTo(-32, 62);
    ctx.lineTo(32, 62);
    ctx.lineTo(44, 126);
    ctx.lineTo(-44, 126);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Pants
    ctx.fillStyle = char.bottomColor;
    drawRoundedRect(ctx, -27, 65, 24, 108, 8);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 3, 65, 24, 108, 8);
    ctx.fill();
    ctx.stroke();

    // Sneakers
    ctx.fillStyle = '#ECEAE4';
    drawRoundedRect(ctx, -30, 168, 28, 14, 6);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 2, 168, 28, 14, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Torso / Outfit Top
  ctx.fillStyle = char.topColor;
  drawRoundedRect(ctx, -38, -22, 76, 94, 24);
  ctx.fill();
  ctx.stroke();

  // Clay highlight or inner collar detail
  if (style === 'clay') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(-14, 6, 14, 30, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Collar / inner shirt
  ctx.fillStyle = '#FAF8F3';
  ctx.beginPath();
  ctx.moveTo(-14, -22);
  ctx.lineTo(0, -4);
  ctx.lineTo(14, -22);
  ctx.closePath();
  ctx.fill();

  // Optional tote bag strap
  if (char.hasToteBag) {
    ctx.strokeStyle = '#E5DEC9';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-22, -20);
    ctx.lineTo(18, 66);
    ctx.stroke();
    ctx.fillStyle = '#EFE9D8';
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = strokeW;
    drawRoundedRect(ctx, 12, 54, 36, 44, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Arms
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = strokeW;
  // Back arm
  ctx.save();
  ctx.translate(-34, -8);
  ctx.rotate(-0.12);
  ctx.fillStyle = char.topColor;
  drawRoundedRect(ctx, -10, 0, 20, 62, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F3D6C1';
  ctx.beginPath();
  ctx.arc(0, 65, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front arm (animated gesture + prop)
  ctx.save();
  ctx.translate(facing * 32, -6);
  ctx.rotate(facing * (-0.35 - armGesture * 0.45));
  ctx.fillStyle = char.topColor;
  drawRoundedRect(ctx, -10, 0, 20, 58, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F3D6C1';
  ctx.beginPath();
  ctx.arc(0, 62, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawProp(ctx, prop, facing * 6, 56, style);
  ctx.restore();

  // Neck
  ctx.fillStyle = '#F0CEB6';
  drawRoundedRect(ctx, -10, -40, 20, 22, 6);
  ctx.fill();

  // Back hair layer for long/bob hair
  ctx.fillStyle = char.hairColor;
  if (char.hairStyle === 'shoulder_bob') {
    drawRoundedRect(ctx, -46, -112, 92, 86, 36);
    ctx.fill();
  } else if (char.hairStyle === 'wavy_long') {
    drawRoundedRect(ctx, -48, -112, 96, 118, 38);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#F7DCC8';
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  ctx.ellipse(0, -76, 40, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (style === 'clay') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-16, -94, 12, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rosy warm cheeks
  ctx.fillStyle = 'rgba(229, 146, 134, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-20 + facing * 4, -64, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(20 + facing * 4, -64, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair front / bangs
  ctx.fillStyle = char.hairColor;
  ctx.beginPath();
  ctx.arc(0, -86, 41, Math.PI * 0.96, Math.PI * 2.04);
  ctx.quadraticCurveTo(20, -90, 0, -96);
  ctx.quadraticCurveTo(-22, -88, -41, -84);
  ctx.closePath();
  ctx.fill();

  // Face features shifted slightly toward facing direction
  const fx = facing * 5;

  // Eyes
  if (blink) {
    ctx.strokeStyle = '#2A2524';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20 + fx, -76);
    ctx.lineTo(-9 + fx, -76);
    ctx.moveTo(9 + fx, -76);
    ctx.lineTo(20 + fx, -76);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#232020';
    ctx.beginPath();
    ctx.ellipse(-14 + fx, -76, 4.5, 5.8, 0, 0, Math.PI * 2);
    ctx.ellipse(14 + fx, -76, 4.5, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye sparkle
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-15.5 + fx, -78, 1.8, 0, Math.PI * 2);
    ctx.arc(12.5 + fx, -78, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glasses
  if (char.hasGlasses) {
    ctx.strokeStyle = '#4B4540';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-14 + fx, -76, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14 + fx, -76, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3 + fx, -76);
    ctx.lineTo(3 + fx, -76);
    ctx.stroke();
  }

  // Eyebrows based on emotion
  ctx.strokeStyle = char.hairColor;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (emotion === 'nervous' || emotion === 'worried' || emotion === 'rushed') {
    ctx.moveTo(-21 + fx, -88);
    ctx.lineTo(-8 + fx, -92);
    ctx.moveTo(8 + fx, -92);
    ctx.lineTo(21 + fx, -88);
  } else {
    ctx.moveTo(-21 + fx, -90);
    ctx.lineTo(-8 + fx, -91);
    ctx.moveTo(8 + fx, -91);
    ctx.lineTo(21 + fx, -90);
  }
  ctx.stroke();

  // Mouth (animated lip sync!)
  ctx.strokeStyle = '#4A322C';
  ctx.lineWidth = 2.6;
  if (mouthOpen > 0.14) {
    ctx.fillStyle = '#B45E58';
    ctx.beginPath();
    ctx.ellipse(fx, -55, 7 + mouthOpen * 3, 3 + mouthOpen * 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'happy' || emotion === 'excited' || emotion === 'hopeful') {
    ctx.beginPath();
    ctx.arc(fx, -59, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (emotion === 'nervous' || emotion === 'worried' || emotion === 'rushed') {
    ctx.beginPath();
    ctx.moveTo(-8 + fx, -53);
    ctx.quadraticCurveTo(fx, -57, 8 + fx, -53);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-7 + fx, -55);
    ctx.lineTo(7 + fx, -55);
    ctx.stroke();
  }

  ctx.restore();
}

function wrapTextSequentially(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = cleanSubtitleText(text).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  if (lines.length > 2) {
    return [lines[0], lines.slice(1).join(' ')];
  }
  return lines;
}

function drawSubtitlesBurnedIn(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  subtitleText: string,
  koreanText?: string,
  koreanSubAlpha = 0,
  reserveKoreanSlot = false
) {
  const clean = cleanSubtitleText(subtitleText);
  if (!clean) return;

  // Measured bottom scrim for guaranteed contrast
  const scrimTop = reserveKoreanSlot ? height * 0.66 : height * 0.72;
  const scrimGrad = ctx.createLinearGradient(0, scrimTop, 0, height);
  scrimGrad.addColorStop(0, 'rgba(18, 22, 20, 0)');
  scrimGrad.addColorStop(0.5, 'rgba(18, 22, 20, 0.5)');
  scrimGrad.addColorStop(1, 'rgba(18, 22, 20, 0.82)');
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, scrimTop, width, height - scrimTop);

  ctx.save();
  ctx.font = '700 30px "Plus Jakarta Sans", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const maxLineWidth = width - 110;
  const lines = wrapTextSequentially(ctx, clean, maxLineWidth);
  const lineHeight = 38;
  const bottomPadding = reserveKoreanSlot ? 56 : 34;

  lines.forEach((line, idx) => {
    const y = height - bottomPadding - (lines.length - 1 - idx) * lineHeight;
    ctx.strokeStyle = 'rgba(15, 20, 18, 0.94)';
    ctx.lineWidth = 8;
    ctx.strokeText(line, width / 2, y, maxLineWidth);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line, width / 2, y, maxLineWidth);
  });

  if (koreanText && koreanSubAlpha > 0.01) {
    const cleanKo = cleanSubtitleText(koreanText);
    ctx.globalAlpha = Math.max(0, Math.min(1, koreanSubAlpha));
    ctx.font = '500 22px "Noto Sans KR", "Plus Jakarta Sans", sans-serif';
    ctx.strokeStyle = 'rgba(15, 20, 18, 0.9)';
    ctx.lineWidth = 5;
    ctx.strokeText(cleanKo, width / 2, height - 18, width - 96);

    ctx.fillStyle = '#D4D9D6';
    ctx.fillText(cleanKo, width / 2, height - 18, width - 96);
  }
  ctx.restore();
}

export function renderFilmFrame(opts: RenderFrameOptions) {
  const {
    ctx,
    width,
    height,
    beat,
    scene,
    beatProgress,
    globalTimeSec,
    mouthOpenChar1,
    mouthOpenChar2,
    koreanSubAlpha = 0,
    reserveKoreanSlot = false,
    hideCanvasSubtitles = false,
  } = opts;
  const style = scene.style;
  const t = quantizeTimeForStyle(globalTimeSec, style);
  const bp = quantizeTimeForStyle(beatProgress, style);

  ctx.save();

  // Subtle camera motion per beat framing
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  if (beat.camera === 'close_char1') {
    zoom = 1.07;
    panX = 35;
  } else if (beat.camera === 'close_char2') {
    zoom = 1.07;
    panX = -35;
  } else if (beat.camera === 'pull_back') {
    zoom = 1.08 - bp * 0.08;
  } else {
    zoom = 1 + bp * 0.03;
  }

  ctx.translate(width / 2 + panX, height / 2 + panY);
  ctx.scale(zoom, zoom);
  ctx.translate(-width / 2, -height / 2);

  drawEnvironment(ctx, width, height, scene, style, t);

  const [char1, char2] = scene.characters;
  const baseY = height * 0.56;
  const blink1 = Math.sin(t * 2.1) > 0.96;
  const blink2 = Math.sin(t * 1.7 + 1.4) > 0.96;

  // Beat-specific character choreography while maintaining 100% same characters/outfits/colors
  if (beat.beatNumber === 1) {
    // Beat 1: Char 1 pacing nervously holding prop
    const paceX = width * 0.44 + Math.sin(bp * Math.PI * 2.4) * 58;
    const facing: 1 | -1 = Math.cos(bp * Math.PI * 2.4) >= 0 ? 1 : -1;
    const bob = Math.abs(Math.sin(t * 6.5)) * 5;
    drawCharacter(
      ctx,
      char1,
      paceX,
      baseY,
      1.06,
      facing,
      beat.emotion,
      mouthOpenChar1,
      blink1,
      -bob,
      Math.sin(t * 4) * 0.25 + 0.3,
      beat.prop === 'none' ? 'cue_cards' : beat.prop,
      style
    );
  } else if (beat.beatNumber === 2) {
    // Beat 2: Char 1 waiting on left, Char 2 hurries in from right
    const char2X = width * 0.85 - Math.min(1, bp * 1.65) * (width * 0.24);
    const runBounce = bp < 0.6 ? Math.abs(Math.sin(t * 12)) * 9 : Math.sin(t * 3) * 2;
    drawCharacter(
      ctx,
      char1,
      width * 0.34,
      baseY,
      1.02,
      1,
      'worried',
      mouthOpenChar1,
      blink1,
      Math.sin(t * 2.5) * 2,
      0.1,
      'cue_cards',
      style
    );
    drawCharacter(
      ctx,
      char2,
      char2X,
      baseY,
      1.04,
      -1,
      beat.emotion,
      mouthOpenChar2,
      blink2,
      -runBounce,
      0.45 + Math.sin(t * 8) * 0.2,
      beat.prop === 'none' ? 'tablet' : beat.prop,
      style
    );
  } else if (beat.beatNumber === 3) {
    // Beat 3: Turn — Char 1 gestures brightly at Char 2's tablet
    drawCharacter(
      ctx,
      char1,
      width * 0.38,
      baseY,
      1.04,
      1,
      beat.emotion,
      mouthOpenChar1,
      blink1,
      Math.sin(t * 3.5) * 3,
      0.65 + Math.sin(t * 4) * 0.15,
      'cue_cards',
      style
    );
    drawCharacter(
      ctx,
      char2,
      width * 0.62,
      baseY,
      1.04,
      -1,
      'hopeful',
      mouthOpenChar2,
      blink2,
      Math.sin(t * 3.5 + 0.8) * 2.5,
      0.35,
      beat.prop === 'none' ? 'tablet' : beat.prop,
      style
    );
  } else {
    // Beat 4: Close — Both smile brightly together!
    const jump1 = Math.abs(Math.sin(t * 4.2)) * 5;
    const jump2 = Math.abs(Math.sin(t * 4.2 + 0.5)) * 5;
    drawCharacter(
      ctx,
      char1,
      width * 0.39,
      baseY,
      1.04,
      1,
      'happy',
      mouthOpenChar1,
      blink1,
      -jump1,
      0.7 + Math.sin(t * 5) * 0.18,
      beat.prop,
      style
    );
    drawCharacter(
      ctx,
      char2,
      width * 0.61,
      baseY,
      1.04,
      -1,
      'happy',
      mouthOpenChar2,
      blink2,
      -jump2,
      0.7 + Math.sin(t * 5 + 0.5) * 0.18,
      'tablet',
      style
    );
  }

  ctx.restore();

  // Subtle top-left beat time stamp (quiet, minimal)
  ctx.save();
  ctx.fillStyle = 'rgba(31, 36, 33, 0.52)';
  drawRoundedRect(ctx, 24, 22, 134, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#F7F5F0';
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${beat.startSec}–${beat.endSec}s · ${beat.phase}`,
    91,
    39
  );
  ctx.restore();

  // Burned-in white bold English subtitles (when rendering offscreen export)
  if (!hideCanvasSubtitles) {
    drawSubtitlesBurnedIn(
      ctx,
      width,
      height,
      beat.subtitle || beat.englishLine,
      beat.koreanTranslation,
      koreanSubAlpha,
      reserveKoreanSlot
    );
  }
}

export async function exportFull30sVideo(params: {
  beats: StoryboardBeat[];
  scene: SceneConfig;
  audioClips: Record<string, BeatAudioClip>;
  envelopes: Record<string, number[]>;
  onProgress: (pct: number) => void;
}): Promise<Blob> {
  const { beats, scene, audioClips, envelopes, onProgress } = params;
  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const dest = audioCtx.createMediaStreamDestination();

  // Decode all beat audio buffers upfront
  const decodedBuffers: Record<string, AudioBuffer> = {};
  for (const beat of beats) {
    const clip = audioClips[beat.id];
    if (clip?.audioDataUrl) {
      const resp = await fetch(clip.audioDataUrl);
      const buf = await resp.arrayBuffer();
      decodedBuffers[beat.id] = await audioCtx.decodeAudioData(buf);
    }
  }

  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const totalDurationSec = 30;
  const startTimeAudio = audioCtx.currentTime + 0.15;

  for (const beat of beats) {
    const buffer = decodedBuffers[beat.id];
    if (buffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(dest);
      source.start(startTimeAudio + beat.startSec);
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Failed to record 30-second video.'));
    recorder.onstop = async () => {
      await audioCtx.close();
      resolve(new Blob(chunks, { type: mimeType }));
    };

    recorder.start(250);
    const startPerf = performance.now();

    const tick = () => {
      const elapsedSec = (performance.now() - startPerf) / 1000;
      if (elapsedSec >= totalDurationSec) {
        onProgress(100);
        recorder.stop();
        return;
      }

      onProgress(Math.min(99, Math.round((elapsedSec / totalDurationSec) * 100)));

      const activeBeat =
        beats.find((b) => elapsedSec >= b.startSec && elapsedSec < b.endSec) ||
        beats[beats.length - 1];
      const beatDuration = activeBeat.endSec - activeBeat.startSec;
      const beatProgress = Math.max(
        0,
        Math.min(1, (elapsedSec - activeBeat.startSec) / Math.max(1, beatDuration))
      );

      const env = envelopes[activeBeat.id] || [];
      const clipDur = audioClips[activeBeat.id]?.durationSec || beatDuration;
      const beatElapsed = elapsedSec - activeBeat.startSec;
      let mouth = 0;
      if (beatElapsed <= clipDur && env.length > 0) {
        const envIdx = Math.min(
          env.length - 1,
          Math.floor((beatElapsed / Math.max(0.1, clipDur)) * env.length)
        );
        mouth = env[envIdx] || 0;
      }

      renderFilmFrame({
        ctx,
        width,
        height,
        beat: activeBeat,
        scene,
        beatProgress,
        globalTimeSec: elapsedSec,
        mouthOpenChar1:
          activeBeat.speaker === 'char1' || activeBeat.speaker === 'both' ? mouth : 0,
        mouthOpenChar2:
          activeBeat.speaker === 'char2' || activeBeat.speaker === 'both' ? mouth : 0,
      });

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  });
}
