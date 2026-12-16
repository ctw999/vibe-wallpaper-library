precision highp float;
varying vec3 light;
varying float flare;
uniform float lines;
void main(){
    float glow=1.;
    if(lines<.5){
        vec2 d=abs(gl_PointCoord*2.-1.);
        float r2=dot(d,d);
        glow=exp(-r2*3.1);
        if(flare>.5)glow=.22*exp(-r2*4.2)+1.48*exp(-r2*49.)+
            exp(-min(d.x,d.y)*34.)*max(0.,1.-sqrt(r2))*.84;
    }
    gl_FragColor=vec4(light*glow,1.);
}
