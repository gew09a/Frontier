/** What a page is told of "behind the lines". */
export interface WireRun { /** Of him who runs. */ id: number; /** Where he runs to, and what it is called. */ x: number; z: number; to: string }
export type DeepServerMsg =
  /** The switch, and who is running for help just now. */ { t: 'deep'; on: boolean; runs: readonly WireRun[] };
