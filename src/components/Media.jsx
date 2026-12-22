import { useEffect, useState } from 'react';

export function Media({ path, type, signed, alt = 'Private shared attachment' }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let live = true;
    setUrl('');
    signed(path)
      .then((u) => {
        if (live) setUrl(u);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [path]);
  if (!url) return <div className="media-loading">Loading private media…</div>;
  if (type?.startsWith('image/'))
    return (
      <a href={url} target="_blank" rel="noreferrer">
        <img className="chat-media" src={url} alt={alt} />
      </a>
    );
  if (type?.startsWith('video/')) return <video className="chat-media" src={url} controls />;
  if (type?.startsWith('audio/')) return <audio src={url} controls />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      Open shared attachment
    </a>
  );
}
