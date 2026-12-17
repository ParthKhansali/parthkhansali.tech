"use client";

import { useState, useSyncExternalStore } from "react";
import { type WallPin } from "@/data/wallPins";
import { sanitizeAvatarUrl } from "@/lib/lounge";
import { LiquidHeartButton } from "@/components/ui/LiquidHeartButton";

const emptySubscribe = () => () => {};

interface WallGalleryProps {
  pins: WallPin[];
}

function formatStaticDate(stamp: number): string {
  if (!stamp) return "Recently";
  return new Date(stamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatRelativeTime(stamp: number): string {
  if (!stamp) return "Recently";
  const diff = Date.now() - stamp;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return formatStaticDate(stamp);
}

export default function WallGallery({ pins }: WallGalleryProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [userLiked, setUserLiked] = useState<Record<string, boolean>>({});

  const handleLike = (id: string, initialLikes: number) => {
    setUserLiked((prev) => {
      const currentlyLiked = prev[id];
      const newStatus = !currentlyLiked;

      setLikes((currentLikes) => {
        const count = currentLikes[id] ?? initialLikes;
        return {
          ...currentLikes,
          [id]: count + (newStatus ? 1 : -1),
        };
      });

      return { ...prev, [id]: newStatus };
    });
  };

  // Divide into 3 columns for stable masonry layout
  const col1: WallPin[] = [];
  const col2: WallPin[] = [];
  const col3: WallPin[] = [];

  pins.forEach((pin, i) => {
    if (i % 3 === 0) col1.push(pin);
    else if (i % 3 === 1) col2.push(pin);
    else col3.push(pin);
  });

  const renderCard = (pin: WallPin) => {
    const currentLikes = likes[pin.id] ?? pin.likes;
    const isLiked = Boolean(userLiked[pin.id]);

    return (
      <article
        key={pin.id}
        className={`wall-pin-card ${pin.drawing ? "is-sketch" : "is-memo"}`}
        style={{
          ["--pin-rotation" as string]: `${pin.rotation}deg`,
        }}
      >
        {/* Scotch Tape Accent */}
        <div className="wall-pin-tape" aria-hidden="true" />

        {/* Card Header: Author Profile */}
        <div className="wall-pin-header">
          <div className="wall-pin-author-badge">
            {sanitizeAvatarUrl(pin.avatar) ? (
              <img
                src={sanitizeAvatarUrl(pin.avatar)}
                alt=""
                className="wall-pin-avatar"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="wall-pin-avatar-fallback">
                {pin.name.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="wall-pin-author-info">
              <span className="wall-pin-name">{pin.name}</span>
              <span className="wall-pin-role">{pin.role}</span>
            </div>
          </div>

          <span className="wall-pin-date">
            {mounted ? formatRelativeTime(pin.createdAt) : formatStaticDate(pin.createdAt)}
          </span>
        </div>

        {/* Polaroid Drawing Frame if sketch */}
        {pin.drawing && (
          <div className="wall-pin-drawing-wrap">
            <img
              src={pin.drawing}
              alt={`Whiteboard sketch by ${pin.name}`}
              className="wall-pin-drawing-img"
              loading="lazy"
            />
          </div>
        )}

        {/* Note / Caption Content */}
        {pin.text && (
          <p className="wall-pin-text">{pin.text}</p>
        )}

        {/* Card Footer: Tag & Interactive Reaction */}
        <div className="wall-pin-footer">
          <span className="wall-pin-tag">#{pin.tag}</span>

          <LiquidHeartButton
            liked={isLiked}
            count={currentLikes}
            label={`Like this pin, currently ${currentLikes} likes`}
            onToggle={() => handleLike(pin.id, pin.likes)}
            className="wall-pin-like-btn"
            size={15}
            fillColor="#00ef4e"
          />
        </div>
      </article>
    );
  };

  return (
    <div className="wall-masonry-gallery kx-handoff">
      <div className="wall-masonry-col">{col1.map(renderCard)}</div>
      <div className="wall-masonry-col">{col2.map(renderCard)}</div>
      <div className="wall-masonry-col">{col3.map(renderCard)}</div>
    </div>
  );
}

