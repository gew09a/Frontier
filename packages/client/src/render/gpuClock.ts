/**
 * How long the graphics card works on a picture. Our own clock only sees how long it takes to ask for one; the answer comes some
 * pictures later, and only from browsers that give it away (Chrome and Edge with a real driver do).
 */
export interface GpuClock {
  begin(): void;
  end(): void;
  /** Called with every answer. */
  onTime: ((ms: number) => void) | null;
}

/** One picture in so many. Asking is cheap, not free. */
const EVERY = 12, WAITING = 4;
interface TimerExt { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

export function createGpuClock(gl: WebGL2RenderingContext): GpuClock | null {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null;
  if (!ext) return null;
  const waiting: WebGLQuery[] = [], free: WebGLQuery[] = [];
  let n = 0, open = false;
  const collect = (): void => {
    while (waiting.length > 0 && gl.getQueryParameter(waiting[0]!, gl.QUERY_RESULT_AVAILABLE)) {
      const q = waiting.shift()!, ns = gl.getQueryParameter(q, gl.QUERY_RESULT) as number;
      free.push(q);
      // The card was interrupted or changed its pace meanwhile: the number means nothing.
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) self.onTime?.(ns / 1e6);
    }
  };
  const self: GpuClock = {
    onTime: null,
    begin() {
      if (!self.onTime || n++ % EVERY !== 0) return;
      collect();
      const q = waiting.length < WAITING ? free.pop() ?? gl.createQuery() : null;
      if (!q) return;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q); waiting.push(q); open = true;
    },
    end() { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); open = false; } },
  };
  return self;
}
