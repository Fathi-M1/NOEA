// services/mock/mock-generator.service.ts
// Deterministic mock implementation of IImageGenerator.
// Used when USE_MOCK_AI=true — no real API calls, realistic timing simulation.
//
// Strategy:
//   generateImages  — uses hashBrief(brief) to pick a category deterministically,
//                     then pulls 4 *distinct* images from that category pool.
//                     Different prompts always produce visually different candidates.
//
//   editImage       — combines hashBrief(brief) with a monotonic call counter so
//                     every edit returns a *different* image, never the same one twice.
//
//   Pool            — 24 Unsplash images across 6 categories (4 each):
//                     nature · urban · portrait · abstract · architecture · night

import type { IImageGenerator, GeneratedImage, SteeringParams } from '@/interfaces/IImageGenerator'
import type { CreativeBrief } from '@/types/creative-brief.types'

// ─────────────────────────────────────────────────────────────────────────────
// Image pool — 6 categories × 4 images = 24 total
// ─────────────────────────────────────────────────────────────────────────────

type Category = 'nature' | 'urban' | 'portrait' | 'abstract' | 'architecture' | 'night'

const IMAGE_POOL: Record<Category, Array<{ url: string; label: string }>> = {
  nature: [
    { url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1024&q=80', label: 'Mountain peaks at golden hour' },
    { url: 'https://images.unsplash.com/photo-1470770903676-69b98201ea1c?w=1024&q=80', label: 'Misty lake, soft dawn light' },
    { url: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1024&q=80', label: 'Aerial forest, bold greens' },
    { url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1024&q=80', label: 'Forest path in morning fog' },
  ],
  urban: [
    { url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1024&q=80', label: 'City skyline at dusk' },
    { url: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1024&q=80', label: 'Urban street, rain reflections' },
    { url: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1024&q=80', label: 'Long exposure traffic, downtown' },
    { url: 'https://images.unsplash.com/photo-1444723121867-7a241cacace9?w=1024&q=80', label: 'Brutalist architecture facade' },
  ],
  portrait: [
    { url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=1024&q=80', label: 'Close-up portrait, dramatic light' },
    { url: 'https://images.unsplash.com/photo-1520813792240-56fc4a3765a7?w=1024&q=80', label: 'Silhouette against window light' },
    { url: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=1024&q=80', label: 'Studio portrait, soft shadows' },
    { url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1024&q=80', label: 'Natural portrait, warm tones' },
  ],
  abstract: [
    { url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=1024&q=80', label: 'Abstract color waves' },
    { url: 'https://images.unsplash.com/photo-1507908708918-778587c9e563?w=1024&q=80', label: 'Geometric light refraction' },
    { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1024&q=80', label: 'Macro paint pour, vivid' },
    { url: 'https://images.unsplash.com/photo-1572435555646-7ad9a149ad91?w=1024&q=80', label: 'Fractal smoke patterns' },
  ],
  architecture: [
    { url: 'https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=1024&q=80', label: 'Modern glass facade' },
    { url: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?w=1024&q=80', label: 'Gothic cathedral interior' },
    { url: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=1024&q=80', label: 'Spiral staircase, top-down' },
    { url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1024&q=80', label: 'Minimalist concrete corridor' },
  ],
  night: [
    { url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1024&q=80', label: 'Starfield over mountain silhouette' },
    { url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=1024&q=80', label: 'Aurora borealis, green curtains' },
    { url: 'https://images.unsplash.com/photo-1532978379173-523e16f371f9?w=1024&q=80', label: 'Neon-lit alley, night rain' },
    { url: 'https://images.unsplash.com/photo-1509515837298-2c67a3933321?w=1024&q=80', label: 'Long exposure moon trail' },
  ],
}

const CATEGORIES = Object.keys(IMAGE_POOL) as Category[]

// All images flattened — used for edit pool (different from generation pool)
const ALL_IMAGES = CATEGORIES.flatMap(cat =>
  IMAGE_POOL[cat].map(img => ({ ...img, category: cat }))
)

// ─────────────────────────────────────────────────────────────────────────────
// Hash function — maps a brief to a stable integer
// ─────────────────────────────────────────────────────────────────────────────

function hashBrief(brief: CreativeBrief): number {
  const text = [
    brief.goal,
    brief.enhancedPrompt,
    brief.mood,
    brief.style,
    brief.theme,
  ]
    .filter(Boolean)
    .join('|')
    .toLowerCase()

  // djb2-style hash
  let hash = 5381
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash) ^ text.charCodeAt(i)
    hash = hash >>> 0 // keep unsigned 32-bit
  }
  return hash
}

// ─────────────────────────────────────────────────────────────────────────────
// MockGenerator
// ─────────────────────────────────────────────────────────────────────────────

export class MockGenerator implements IImageGenerator {
  // Monotonic counter for edit iterations — ensures each edit call returns
  // a different image even when called with the same brief
  private editCounter = 0

  // ── generateImages ─────────────────────────────────────────────────────────
  // Picks a category deterministically from the brief hash, then returns
  // count *distinct* images from that category's pool (wrapping if count > 4).

  async generateImages(brief: CreativeBrief, count: number): Promise<GeneratedImage[]> {
    const hash     = hashBrief(brief)
    const catIndex = hash % CATEGORIES.length
    const category = CATEGORIES[catIndex]!
    const pool     = IMAGE_POOL[category]

    const jobs = Array.from({ length: count }, (_, i) =>
      this.generateMockImage(brief, pool, i, hash)
    )
    return Promise.all(jobs)
  }

  // ── editImage ──────────────────────────────────────────────────────────────
  // Combines brief hash + editCounter to pick a unique image each call.
  // Deliberately avoids the same pool as generateImages so the edit looks
  // visually distinct from the source candidates.

  async editImage(
    brief:           CreativeBrief,
    currentImageUrl: string,
    steering:        SteeringParams
  ): Promise<GeneratedImage> {
    await sleep(600 + Math.random() * 400)

    this.editCounter++

    const hash     = hashBrief(brief)
    // XOR hash with counter and source URL length to always get a different pick
    const mixedKey = (hash ^ (this.editCounter * 2654435761)) + currentImageUrl.length
    const idx      = Math.abs(mixedKey) % ALL_IMAGES.length
    const candidate = ALL_IMAGES[idx]!

    return {
      url:      candidate.url,
      provider: 'mock',
      model:    'mock-generator',
      seed:     (hash ^ this.editCounter) >>> 0,
      width:    1024,
      height:   1024,
      generationParams: {
        prompt:   brief.enhancedPrompt,
        steering: JSON.stringify(steering),
        editOf:   currentImageUrl,
        mockLabel: candidate.label,
        iteration: this.editCounter,
      },
    }
  }

  // ── generateMockImage — internal ───────────────────────────────────────────

  private async generateMockImage(
    brief:    CreativeBrief,
    pool:     Array<{ url: string; label: string }>,
    index:    number,
    hash:     number,
  ): Promise<GeneratedImage> {
    // Stagger delays to feel like parallel API calls completing at different times
    await sleep(500 + index * 180 + Math.random() * 200)

    // Each slot picks a different image from the pool
    const candidate = pool[index % pool.length]!

    return {
      url:      candidate.url,
      provider: 'mock',
      model:    'mock-generator',
      seed:     (hash + index * 1337) >>> 0,
      width:    1024,
      height:   1024,
      generationParams: {
        prompt:    brief.enhancedPrompt,
        mockLabel: candidate.label,
        index,
      },
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
