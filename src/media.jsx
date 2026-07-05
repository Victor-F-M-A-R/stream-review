import React, { useEffect, useMemo, useState } from 'react';

const palette = {
  series: ['#eef4ff', '#d7e8ff', '#007aff'],
  movie: ['#f6f1ff', '#e6dafb', '#6e56cf'],
  anime: ['#fff4ed', '#ffe0cc', '#ff7a1a'],
  backdrop: ['#f7f8fa', '#e7ebf0', '#111827']
};

function initials(title='SR'){
  return String(title).split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase() || 'SR';
}

export function fallbackImage(title='Stream Review', type='series', wide=false){
  const [bg, mid, accent] = palette[wide?'backdrop':type] || palette.series;
  const w = wide ? 900 : 500;
  const h = wide ? 520 : 750;
  const label = initials(title);
  const safeTitle = String(title).replace(/[<&>]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${bg}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
      <filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#1d2633" flood-opacity=".16"/></filter>
    </defs>
    <rect width="${w}" height="${h}" rx="34" fill="url(#g)"/>
    <circle cx="${w*0.86}" cy="${h*0.18}" r="${wide?150:110}" fill="#fff" opacity=".55"/>
    <circle cx="${w*0.12}" cy="${h*0.82}" r="${wide?130:90}" fill="${accent}" opacity=".13"/>
    <g filter="url(#s)"><rect x="${w*.13}" y="${h*.18}" width="${w*.74}" height="${h*.48}" rx="28" fill="#fff" opacity=".82"/></g>
    <text x="50%" y="${h*.44}" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="${wide?92:104}" font-weight="800" fill="${accent}">${label}</text>
    <text x="50%" y="${h*.76}" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="${wide?36:34}" font-weight="750" fill="#111827">${safeTitle}</text>
    <text x="50%" y="${h*.83}" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="${wide?22:20}" font-weight="600" fill="#6b7280">Stream Review</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function SafeImage({ src, title, type='series', wide=false, alt='', ...props }){
  const fallback = useMemo(()=>fallbackImage(title || alt || 'Stream Review', type, wide),[title, alt, type, wide]);
  const [current, setCurrent] = useState(src || fallback);
  useEffect(()=>setCurrent(src || fallback),[src, fallback]);
  return <img {...props} src={current} alt={alt || title || ''} loading="lazy" decoding="async" onError={()=> current !== fallback && setCurrent(fallback)} />;
}
