/** Stable renderer API. Source fragments form one inline IIFE with unchanged bytes;
 * WebGPU, fallback, observer and preview event order remain identical. */
import {MOTION_SHADER_CODE} from './motion-runtime/shader-code'
import {MOTION_GPU_DEVICE} from './motion-runtime/gpu-device'
import {MOTION_FALLBACK_RENDERER} from './motion-runtime/fallback-renderer'
import {MOTION_SHADER_LIFECYCLE} from './motion-runtime/shader-lifecycle'
import {MOTION_SCROLL_AND_TILT} from './motion-runtime/scroll-and-tilt'
import {MOTION_PREVIEW_DISPATCH} from './motion-runtime/preview-dispatch'

export {MOTION_CSS} from './motion-runtime/styles'
export const MOTION_SCRIPT = MOTION_SHADER_CODE + MOTION_GPU_DEVICE + MOTION_FALLBACK_RENDERER + MOTION_SHADER_LIFECYCLE + MOTION_SCROLL_AND_TILT + MOTION_PREVIEW_DISPATCH
