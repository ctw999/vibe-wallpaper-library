attribute vec2 uv;
uniform float t,angle,aspect,fit;
varying vec3 data;
void main(){
    float u=uv.x;
    float a=-3.14159265*7.64*u+1.15+angle;
    float r=.12+2.27*u;
    float w=uv.y*2.-1.;
    float x=sin(a)*r*min(1.,aspect*1.42);
    float y=3.54-6.28*u-.12*cos(a+.7)+w*(.094+.181*u)*(1.-.80*smoothstep(.956,1.,u));
    x*=fit;
    y=y*fit+5.3*(1.-fit);
    gl_Position=vec4(x/(aspect*5.),y*.2,0.,1.);
    data=vec3(u,w,cos(a));
}
