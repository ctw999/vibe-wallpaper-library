precision mediump float;
varying vec3 col;
void main(){
    vec2 d=gl_PointCoord*2.-1.;
    float r=dot(d,d);
    gl_FragColor=vec4(col*(exp(-r*6.)+.16*exp(-r*2.7))*(1.-smoothstep(.6,1.,r)),1.);
}
