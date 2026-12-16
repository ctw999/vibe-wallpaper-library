precision highp float;
uniform float t,unwind;
varying vec3 data;
void main(){
    float u=data.x,w=abs(data.y);
    float front=smoothstep(-.34,.08,data.z);
    float fade=front*(1.-smoothstep(.963,1.,u))*smoothstep(.0,.033,u)*smoothstep(0.,.046,unwind-u);
    float thread=exp(-abs(w-.375)*25.);
    float gloss=pow(.5+.5*cos(u*54.-t*1.55),4.);
    vec3 satin=mix(vec3(.49,.012,.041),vec3(.97,.14,.088),.43+.25*cos(u*51.)+.32*gloss);
    satin+=.075*cos(u*3200.+data.y*441.);
    vec3 color=satin+vec3(1.,.79,.38)*(.93+gloss)*thread;
    vec3 aura=vec3(1.,.45,.18)*(.83*thread+.2*pow(1.-w,2.));
    float alpha=1.-smoothstep(.38,.46,w);
    gl_FragColor=vec4(fade*(mix(aura,color,alpha)),fade*alpha);
}
