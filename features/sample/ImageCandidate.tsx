'use client'

// features/sample/ImageCandidate.tsx
// Single generated image card in the Sample gallery.
// Selected state: 2px Verdigris border around the whole card.
// Like/favorite icon: top-right, small and unobtrusive.
// Styled with NOEA design tokens.

import { useState } from 'react'
import { ThumbsUp, ThumbsDown, Star } from 'lucide-react'
import type { SampleImageResult } from '@/app/api/sample/route'

interface ImageCandidateProps {
  image:      SampleImageResult
  index:      number
  isSelected: boolean
  onSelect:   (image: SampleImageResult) => void
  onFeedback: (imageId: string, feedback: { liked?: boolean; favorited?: boolean }) => void
}

export function ImageCandidate({
  image,
  index,
  isSelected,
  onSelect,
  onFeedback,
}: ImageCandidateProps) {
  const [liked,     setLiked]     = useState<boolean | null>(null)
  const [favorited, setFavorited] = useState(false)

  function handleLike(value: boolean) {
    const newLiked = liked === value ? null : value
    setLiked(newLiked)
    onFeedback(image.id, { liked: newLiked ?? undefined, favorited })
  }

  function handleFavorite() {
    const newFav = !favorited
    setFavorited(newFav)
    onFeedback(image.id, { liked: liked ?? undefined, favorited: newFav })
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`Select image candidate ${index + 1}`}
      onClick={() => onSelect(image)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') onSelect(image) }}
      style={{
        position:     'relative',
        borderRadius: '10px',
        overflow:     'hidden',
        cursor:       'pointer',
        outline:      'none',
        border:       isSelected
          ? '2px solid var(--noea-verdigris)'
          : '2px solid rgba(243,238,228,0.06)',
        transition:   'border-color 200ms ease, transform 200ms ease',
        transform:    isSelected ? 'scale(1.01)' : 'scale(1)',
      }}
      className="noea-image-candidate"
    >
      {/* Image — 4px radius on the image itself (clipped by parent overflow) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.imageUrl}
        alt={`Generated image candidate ${index + 1}`}
        style={{
          width:        '100%',
          aspectRatio:  '1 / 1',
          objectFit:    'cover',
          display:      'block',
          borderRadius: '4px',
          transition:   'opacity 200ms ease',
          opacity:      isSelected ? 0.95 : 1,
        }}
        loading="lazy"
      />

      {/* Selected overlay tint */}
      {isSelected && (
        <div style={{
          position:       'absolute',
          inset:          0,
          background:     'rgba(79,122,108,0.08)',
          pointerEvents:  'none',
          borderRadius:   '8px',
        }} />
      )}

      {/* Top-right: favorite + index badge */}
      <div
        style={{
          position:      'absolute',
          top:           '8px',
          right:         '8px',
          display:       'flex',
          alignItems:    'center',
          gap:           '4px',
        }}
        onClick={e => e.stopPropagation()}
        onKeyDown={e => e.stopPropagation()}
        role="presentation"
      >
        {/* Favorite button — always visible, small */}
        <button
          type="button"
          aria-label="Favourite"
          aria-pressed={favorited}
          onClick={handleFavorite}
          style={{
            width:          '28px',
            height:         '28px',
            borderRadius:   '50%',
            background:     favorited ? 'rgba(237,211,70,0.20)' : 'rgba(20,21,28,0.65)',
            backdropFilter: 'blur(4px)',
            border:         favorited ? '1px solid rgba(237,211,70,0.40)' : '1px solid rgba(243,238,228,0.10)',
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
            cursor:         'pointer',
            transition:     'background 150ms ease, border-color 150ms ease',
          }}
        >
          <Star
            size={12}
            style={{
              color:  favorited ? '#f7d857' : 'rgba(237,231,218,0.55)',
              fill:   favorited ? '#f7d857' : 'none',
            }}
          />
        </button>
      </div>

      {/* Selected badge top-left */}
      {isSelected && (
        <div style={{
          position:      'absolute',
          top:           '8px',
          left:          '8px',
          display:       'flex',
          alignItems:    'center',
          gap:           '4px',
          background:    'var(--noea-verdigris)',
          borderRadius:  '99px',
          padding:       '3px 8px 3px 6px',
          fontFamily:    'var(--font-utility)',
          fontSize:      '10px',
          fontWeight:    600,
          color:         '#FFFFFF',
        }}>
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
            <path d="M1 4l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Selected
        </div>
      )}

      {/* Bottom bar — feedback buttons */}
      <div
        style={{
          position:   'absolute',
          bottom:     0,
          left:       0,
          right:      0,
          padding:    '8px 10px',
          background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.35) 60%, transparent 100%)',
          opacity:    isSelected ? 1 : 0,
          transition: 'opacity 200ms ease',
          display:    'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        onClick={e => e.stopPropagation()}
        onKeyDown={e => e.stopPropagation()}
        role="presentation"
        className="noea-candidate-bar"
      >
        {/* Seed / provider */}
        <span style={{
          fontFamily: 'var(--font-utility)',
          fontSize:   '10px',
          color:      'rgba(255,255,255,0.45)',
          maxWidth:   '80px',
          overflow:   'hidden',
          textOverflow:'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {image.seed ? `#${image.seed}` : image.provider}
        </span>

        {/* Like / dislike */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <FeedbackButton
            label="Dislike"
            active={liked === false}
            activeColor="rgba(248,113,113,0.25)"
            activeBorder="rgba(248,113,113,0.50)"
            activeIconColor="#f87171"
            onClick={() => handleLike(false)}
          >
            <ThumbsDown size={12} />
          </FeedbackButton>

          <FeedbackButton
            label="Like"
            active={liked === true}
            activeColor="rgba(79,122,108,0.25)"
            activeBorder="rgba(79,122,108,0.50)"
            activeIconColor="#4F7A6C"
            onClick={() => handleLike(true)}
          >
            <ThumbsUp size={12} />
          </FeedbackButton>
        </div>
      </div>
    </div>
  )
}

// ── FeedbackButton ────────────────────────────────────────────────────────────

interface FeedbackButtonProps {
  label:           string
  active:          boolean
  activeColor:     string
  activeBorder:    string
  activeIconColor: string
  onClick:         () => void
  children:        React.ReactNode
}

function FeedbackButton({ label, active, activeColor, activeBorder, activeIconColor, onClick, children }: FeedbackButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      style={{
        width:          '26px',
        height:         '26px',
        borderRadius:   '50%',
        background:     active ? activeColor : 'rgba(255,255,255,0.12)',
        border:         active ? `1px solid ${activeBorder}` : '1px solid transparent',
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        cursor:         'pointer',
        color:          active ? activeIconColor : 'rgba(255,255,255,0.60)',
        transition:     'background 150ms ease, color 150ms ease',
      }}
    >
      {children}
    </button>
  )
}
