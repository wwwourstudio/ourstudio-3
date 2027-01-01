export const STYLE_DIRECTIONS = [
  { label: 'Editorial', value: 'editorial magazine photography, balanced natural daylight' },
  { label: 'Golden', value: 'warm golden hour sunlight, rich amber shadows, wide lens' },
  { label: 'Moody', value: 'blue-hour twilight, dramatic cinema lighting, subtle grain' },
  { label: 'Nordic', value: 'soft overcast minimalist composition, muted slate and mist' },
]

export const MEDIA_MOTION_OPTIONS = [
                  { label: 'Water shimmer', anim: { shader: 'water' as const, shaderTrigger: 'always' as const, shaderIntensity: 0.55, shaderSpeed: 'slow' as const } },
                  { label: 'Aurora glow', anim: { shader: 'aurora' as const, shaderTrigger: 'always' as const, shaderIntensity: 0.55, shaderSpeed: 'slow' as const } },
                  { label: 'Slow wave', anim: { shader: 'wave' as const, shaderTrigger: 'always' as const, shaderIntensity: 0.5, shaderSpeed: 'slow' as const } },
                  { label: 'Parallax drift', anim: { scroll: 'parallax' as const } },
]
