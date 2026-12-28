import { goodsOf, pack, type Cast } from '../../continent/foundry.ts';
import { shapeOf } from '../pieces/common.ts';
import { PIECES } from '../pieces/index.ts';
import { styleOf } from '../styles.ts';

/** Puts the great things of a dungeon together while somebody walks towards them (closeUp.ts). It needs no ground: a kind, a variant, and that is all. */
export interface ToCarver { n: number; kind: string; v: number; style: string; tall: number; s: number }
export type FromCarver = { n: number; c: Cast } | { n: number; error: string };
const page = self as unknown as { postMessage(m: FromCarver, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToCarver>) => void) | null };
const early: ToCarver[] = []; let ready = false;
const cast = ({ n, kind, v, style, tall, s }: ToCarver): void => { try { const c = pack(shapeOf(PIECES[kind]!, v, { style: styleOf(style), tall, s }, false)); page.postMessage({ n, c }, goodsOf(c)); } catch (err) { page.postMessage({ n, error: String(err) }); } };
page.onmessage = (e) => { if (ready) cast(e.data); else early.push(e.data); };
void import('../../kit/modelled/index.ts').then((k) => k.shapes()).then(() => { ready = true; for (const o of early.splice(0)) cast(o); }, (err: unknown) => { page.onmessage = (e) => { page.postMessage({ n: e.data.n, error: String(err) }); }; for (const o of early.splice(0)) page.postMessage({ n: o.n, error: String(err) }); });
