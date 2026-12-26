/**
 * The sky over a land of which one sees a hundred and fifty metres (render/graphics.ts): the colour of the haze, high enough up that every hill
 * and tower ends in it and not in front of blue, then the country's own sky, and where the sun stands. `high`: what the uniform for the top of it is called.
 */
export const plainSky = (high: string): string => /* glsl */`
varying vec3 vDir;
uniform vec3 uHorizon, uMid, ${high}, uSun;
void main() {
  vec3 d = normalize( vDir );
  gl_FragColor = vec4( mix( mix( uHorizon, uMid, 0.75 ), ${high}, smoothstep( 0.30, 0.95, d.y ) ) + vec3( 0.30, 0.27, 0.20 ) * pow( max( dot( d, uSun ), 0.0 ), 90.0 ) * dot( uMid, vec3( 0.4 ) ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix( linearToOutputTexel( vec4( uHorizon, 1.0 ) ).rgb, gl_FragColor.rgb, smoothstep( 0.12, 0.62, d.y ) );
}`;
