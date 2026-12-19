import { SCHOOL_LOGO_URL } from '../data/seedData.js';
import { iconSvg } from './icons.js';

export function escapeHtml(value) {
  const str = value == null ? '' : String(value);
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeUrl(raw, fallback = '') {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) {
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
      if (trimmed === '/api/school-logo') return './assets/aistudio/image_f44e9004.png';
      if (trimmed.startsWith('/assets/')) return `.${trimmed}`;
    }
    return trimmed;
  }
  if (
    /^data:(image\/[a-zA-Z0-9+.-]+|application\/pdf);base64,/i.test(trimmed) ||
    /^data:image\/svg\+xml;charset=utf-8,/i.test(trimmed)
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export const HOME_BANNER_URL = '/assets/aistudio/Nakhonsawan_Teacher_Banner_29300ee6.png';

export function schoolLogoHtml(className = 'w-10 h-10') {
  return `<img src="${escapeHtml(safeUrl(SCHOOL_LOGO_URL))}" alt="ตราประจำโรงเรียนนครสวรรค์" data-school-logo="true" class="${escapeHtml(className)} object-contain shrink-0 rounded-md bg-white" />`;
}

export function renderPageHeroHeaderHtml(opts = {}) {
  const tag = opts.tag === 'section' ? 'section' : 'header';
  const defaultMedia = opts.icon
    ? `<span class="km-header-icon-box" aria-hidden="true">${iconSvg(opts.icon, 'h-5 w-5 sm:h-6 sm:w-6')}</span>`
    : `<span class="km-header-icon-box p-1">${schoolLogoHtml('h-full w-full rounded-md bg-white/95')}</span>`;
  const mediaHtml = opts.mediaHtml ?? defaultMedia;
  const eyebrowHtml = opts.eyebrowHtml || '';
  const titleHtml = opts.titleHtml || '';
  const titleAttrs = opts.titleAttrs ? ` ${opts.titleAttrs}` : '';
  const subtitleHtml = opts.subtitleHtml || '';
  const actionsHtml = opts.actionsHtml || '';
  const footerStripHtml = opts.footerStripHtml || '';
  const bodyPadding = opts.paddingClass ? ` ${opts.paddingClass}` : '';

  return `<${tag} class="km-hero">
    <div aria-hidden="true" class="h-1 w-full bg-gradient-to-r from-[#531D69] via-[#742B90] to-[#F59E0B]"></div>
    <div class="km-header-banner px-4 py-3 sm:px-5 sm:py-3.5${bodyPadding}">
      <div class="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div class="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          ${mediaHtml}
          <div class="min-w-0 flex-1">
            ${eyebrowHtml ? `<div class="km-hero-eyebrow">${eyebrowHtml}</div>` : ''}
            <h1${titleAttrs} class="km-hero-title">${titleHtml}</h1>
            ${subtitleHtml ? `<div class="km-hero-sub">${subtitleHtml}</div>` : ''}
          </div>
        </div>
        ${actionsHtml ? `<div class="flex flex-wrap items-center gap-2 shrink-0">${actionsHtml}</div>` : ''}
      </div>
    </div>
    ${footerStripHtml}
  </${tag}>`;
}

export function schoolLogoFallbackSvg(className = 'w-10 h-10') {
  return `<svg viewBox="0 0 64 64" class="${escapeHtml(className)} shrink-0" role="img" aria-label="ตราประจำโรงเรียนนครสวรรค์">
    <rect width="64" height="64" rx="12" fill="#742B90" />
    <circle cx="32" cy="32" r="23" fill="none" stroke="#FFFFFF" stroke-width="2.5" />
    <path d="M32 14 L38 24 L46 24 L40 31 L43 42 L32 36 L21 42 L24 31 L18 24 L26 24 Z" fill="#FFFFFF" />
    <text x="32" y="53" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="700" font-family="sans-serif">นว</text>
  </svg>`;
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
      }
    };
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ที่เลือกได้'));
    reader.readAsDataURL(file);
  });
}

export function renderProgressDonutSvg(percent, ariaLabelPrefix = 'ความครบถ้วนหลักฐาน') {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = 36;
  const circumference = 2 * Math.PI * r;
  const dash = (clamped / 100) * circumference;
  return `<svg viewBox="0 0 92 92" class="h-24 w-24 shrink-0 -rotate-90" role="img" aria-label="${escapeHtml(ariaLabelPrefix)} ${clamped}%">
    <circle cx="46" cy="46" r="${r}" fill="none" stroke="#E7D8EF" stroke-width="11" />
    <circle cx="46" cy="46" r="${r}" fill="none" stroke="#16A34A" stroke-width="11" stroke-linecap="round" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" />
  </svg>`;
}

export function applyImageCandidatesWithFallback(imgEl, urls) {
  if (!imgEl) return;
  const candidates = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [])
        .map((u) => safeUrl(u || '', ''))
        .filter((u) => u && u !== '#')
    )
  );
  let step = 0;
  imgEl.style.opacity = '0.5';
  imgEl.onload = () => {
    imgEl.style.opacity = '1';
  };
  imgEl.onerror = () => {
    step += 1;
    if (step < candidates.length) {
      imgEl.src = candidates[step];
      return;
    }
    imgEl.style.opacity = '1';
  };
  imgEl.src = candidates[0] || '#';
}

export function renderConfirmModalHtml(opts) {
  const danger = opts.danger ?? true;
  const confirmLabel = opts.confirmLabel ?? 'ยืนยันดำเนินการ';
  const cancelLabel = opts.cancelLabel ?? 'ยกเลิก';
  return `<div
    id="confirm-dialog-overlay"
    class="fixed inset-0 z-50 flex items-center justify-center bg-[#2A0F35]/60 backdrop-blur-xs p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="confirm-dialog-title"
  >
    <div class="w-full max-w-md rounded-2xl border border-[#B98CCA] bg-white p-6 shadow-xl">
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            danger ? 'bg-red-50 text-red-700' : 'bg-[#FAF6FB] text-[#742B90]'
          }">
            ${iconSvg('alert-triangle', 'h-5 w-5')}
          </div>
          <div>
            <h2 id="confirm-dialog-title" class="km-h2">
              ${escapeHtml(opts.title)}
            </h2>
            <p class="km-prose mt-1.5">
              ${escapeHtml(opts.description)}
            </p>
          </div>
        </div>
        <button
          type="button"
          data-confirm-cancel="true"
          aria-label="ปิดหน้าต่างยืนยัน"
          class="rounded-lg p-1.5 text-zinc-500 hover:bg-[#FAF6FB] hover:text-[#431853]"
        >
          ${iconSvg('x', 'h-4 w-4')}
        </button>
      </div>
      <div class="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          data-confirm-cancel="true"
          class="km-btn-secondary"
        >
          ${escapeHtml(cancelLabel)}
        </button>
        <button
          type="button"
          data-confirm-ok="true"
          class="rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer ${
            danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#742B90] hover:bg-[#531D69]'
          }"
        >
          ${escapeHtml(confirmLabel)}
        </button>
      </div>
    </div>
  </div>`;
}

export function renderLightboxModalHtml(att) {
  const isCanva = att.kind === 'canva';
  const safeHref = safeUrl(att.url);
  const safeEmbed = safeUrl(att.embedUrl || att.url);
  return `<div
    id="lightbox-overlay"
    class="fixed inset-0 z-50 flex items-center justify-center bg-[#2A0F35]/85 backdrop-blur-xs p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="lightbox-dialog-title"
  >
    <div class="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-[#B98CCA] bg-white shadow-2xl">
      <div class="km-card-head-soft">
        <h2 id="lightbox-dialog-title" class="km-h2 flex items-center gap-2">
          ${
            isCanva
              ? iconSvg('palette', 'h-4 w-4 text-[#00C4CC]')
              : iconSvg('image', 'h-4 w-4 text-[#742B90]')
          }
          <span>${escapeHtml(att.name)}</span>
        </h2>
        <div class="flex items-center gap-2">
          ${
            isCanva && safeHref
              ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" class="km-btn-secondary">
                  <span>เปิดใน Canva</span>
                  ${iconSvg('external-link', 'h-3.5 w-3.5')}
                </a>`
              : ''
          }
          <button
            type="button"
            data-lightbox-close="true"
            aria-label="ปิดภาพขยาย"
            class="rounded-lg p-1.5 text-zinc-500 hover:bg-[#E7D8EF] hover:text-[#431853]"
          >
            ${iconSvg('x', 'h-5 w-5')}
          </button>
        </div>
      </div>
      ${
        isCanva
          ? `<iframe src="${escapeHtml(safeEmbed)}" title="${escapeHtml(att.name)}" allowfullscreen class="h-[70vh] w-full border-0 bg-[#FAF6FB]"></iframe>`
          : `<img src="${escapeHtml(safeHref)}" alt="${escapeHtml(att.name)}" class="max-h-[75vh] w-full object-contain bg-zinc-950" />`
      }
      ${
        att.caption
          ? `<div class="border-t border-[#E7D8EF] bg-[#FAF6FB] px-5 py-3 text-xs leading-relaxed text-[#431853]">${escapeHtml(att.caption)}</div>`
          : ''
      }
    </div>
  </div>`;
}
