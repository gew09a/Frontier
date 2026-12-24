/**
 * How much a point belongs to a road, 0..1, for the ground and for what grows on it, so that grass thins out exactly where the
 * earth begins. `road` counts metres from the middle line, `n` is the slow drift that keeps every edge from being a line.
 */
export const WAY_GLSL = /* glsl */`
float wayShare( float road, float n ) { return 1.0 - smoothstep( 1.30, 3.70, road + ( n - 0.5 ) * 1.5 ); }
`;
