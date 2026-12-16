precision highp float;
varying vec2 v;
uniform vec3 hue;
uniform float power;
uniform float star;
float line(vec2 p,vec2 end){
    return length(p-end*clamp(dot(p,end)/dot(end,end),0.,1.));
}
void main(){
    vec2 p=v*2.-1.;
    float r=length(p);
    float d=min(abs(p.x),abs(p.y)*1.6);
    vec3 c=hue*(exp(-r*4.)*.39+exp(-r*15.)*1.62+exp(-d*175.)*max(0.,1.-r)*.83);
    c+=vec3(1.,.94,.83)*exp(-r*r*275.)*1.62;
    if(star>.5) {
        p*=3.0;
        float a=mod(atan(p.x,p.y)+.62831853,1.25663706)-.62831853;
        vec2 q=length(p)*vec2(sin(abs(a)),cos(a));
        vec2 b=vec2(.2586,.356),top=vec2(0.,1.);
        float edge=line(q-top,b-top);
        float seam=min(line(q,top),line(q,b));
        c*=.44;
        c+=vec3(1.,.78,.41)*(1.29*exp(-edge*71.)+.94*exp(-seam*86.)+.23*exp(-edge*14.)+.12*exp(-seam*12.));
        c+=vec3(.25,.14,.04)*(1.-smoothstep(.96,1.,q.y+q.x*2.49));
    }
    gl_FragColor=vec4(c*power*(1.-smoothstep(.83,1.,r)),1.);
}
