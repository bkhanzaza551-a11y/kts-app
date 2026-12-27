export function lessonVideoSource(value) {
  const url = typeof value === 'string' ? value.trim() : '';
  if (!/^https?:\/\/[^/\s?#]+/i.test(url)) return null;

  const youtube = url.match(/^https?:\/\/(?:www\.|m\.)?(youtube\.com|youtu\.be)\/(.*)$/i);
  if (!youtube) return { url, embedded: false };

  const path = youtube[2];
  const id = youtube[1].toLowerCase() === 'youtu.be'
    ? path.match(/^([\w-]{11})(?=[/?#]|$)/)?.[1]
    : (path.match(/^(?:embed|shorts)\/([\w-]{11})(?=[/?#]|$)/)?.[1]
      || (path.startsWith('watch?') && path.slice(5).match(/[?&]v=([\w-]{11})(?=[&#]|$)/)?.[1]));

  return id ? {
    url: 'https://www.youtube.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0',
    embedded: true,
  } : null;
}

export function lessonVideoHtml(source) {
  const src = source.url.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const player = source.embedded
    ? '<iframe title="Lesson video" src="' + src + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>'
    : '<video controls autoplay playsinline preload="metadata" src="' + src + '"></video>';
  return '<!doctype html><html><head>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>html,body,video,iframe{margin:0;width:100%;height:100%;background:#000;border:0}video{object-fit:contain}</style>' +
    '</head><body>' + player +
    '<script>const v=document.querySelector("video");if(v){' +
    'const send=s=>window.ReactNativeWebView.postMessage(s);' +
    'v.addEventListener("loadedmetadata",()=>send("ready"));' +
    'v.addEventListener("error",()=>send("error"));' +
    'if(v.error)send("error");else if(v.readyState>0)send("ready");}' +
    '</script></body></html>';
}
