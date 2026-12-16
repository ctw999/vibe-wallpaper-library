attribute vec3 position;
attribute vec4 aInfo;
uniform float age,aspect,pixels,radius,style;
uniform vec2 center;
uniform vec3 hue,accent;
varying vec3 col;
void main(){
    // A wind-damped expanding sphere with varying trail lengths and downward drift.
    float behind=aInfo.w;
    float seed=aInfo.z;
    float seconds=age-behind*min(age*.84,.29+.47*age)*(.72+.28*seed);
    float life=age/(aInfo.x*2.65);
    float decay=1.-smoothstep(.56,1.,life);
    float head=1.-smoothstep(.0,.11,behind);
    float distanceFlown=1.12*(1.-exp(-2.35*seconds));
    vec2 dir=position.xy;
    if(style==1.) dir=normalize(dir)*(.87+.13*seed);
    if(style==2.) dir*=vec2(.9,1.14);
    vec2 pos=dir*distanceFlown;
    pos.y-=seconds*seconds*(style==2.?.245:.151);
    pos.x+=.048*seconds*seconds+sin(seconds*10.+seed*241.)*.0025;
    pos*=radius*(1.+position.z*.089);
    float twinkle=.59+.41*cos(seconds*(13.+20.*seed)+seed*193.);
    float shine=.13+.87*twinkle;
    float brightness=(1.06*head+.29+.82*shine)*pow(1.-behind,.83)*decay;
    brightness*=smoothstep(.0,.21,seconds+.015)*(.23+.59*seed);
    brightness*=mix(1.,shine,smoothstep(.34,.71,life));
    vec3 light=mix(hue,accent,smoothstep(.34,.56,aInfo.y));
    vec3 gold=vec3(1.,.72,.36);
    col=brightness*mix(light,gold,smoothstep(.35,.93,life));
    col+=vec3(1.,.91,.78)*head*(1.-life)*.14*decay;
    col*=min(1.,.44+.43*radius)*(.78+.22*cos(behind*seed*98.));
    float size=(.024+.015*seed+.018*head)*(.7+.38*decay)*pixels;
    gl_PointSize=max(1.,size);
    gl_Position=vec4((center+pos)/vec2(aspect*5.,5.),0.,1.);
}
