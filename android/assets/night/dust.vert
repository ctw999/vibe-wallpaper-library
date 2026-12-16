// Consecutive vertices share a seed, so each flake can also draw a tapered motion trail.
attribute vec2 uv;
uniform float aspect,pixels,intro,lines,fit;
varying vec3 light;
varying float flare;
const float tau=6.2831853;
void main(){
    float k=uv.y, endpoint=mod(uv.x,2.);
    if(lines<.5) k=fract(k+endpoint*.4157);
    vec4 random=fract(vec4(572.271,2173.91,5571.317,8453.79)*k);
    float a=fract(k*177.739)*tau;
    float depth=random.x;
    float h=random.y;
    float size=random.z;
    float spark=random.w;
    float time=max(0.,intro-3.86);
    float push=clamp(time*(.86+.63*depth)-.09*h,0.,1.);
    float expand=1.-pow(1.-push,3.);
    float streak=(1.-smoothstep(.18,1.,push))*(.20+.55*spark);
    float rest=max(0.,time-.46);
    float radius=(.045+1.47*pow(size,.82))*(1.+.092*rest*depth);
    float swirl=rest*(depth-.38)*.34+.082*sin(2.7*rest+a*4.)*rest;
    float theta=a+swirl;
    vec2 axis=vec2(cos(theta),sin(theta));
    vec2 field=axis*radius;
    field+=rest*.025*vec2(sin(rest*2.+43.*k),cos(rest*2.+21.*k));
    field*=expand*(1.-lines*endpoint*streak);
    // An outer layer remains aloft while the inner grains flow into three helices.
    float thread=floor(fract(k*23.53)*3.);
    float ambient=step(.79,depth);
    float gather=smoothstep(6.36+.41*depth,7.84+.16*spark,intro)*(1.-ambient);
    float diverge=smoothstep(8.58,9.85+.31*h,intro);
    float phase=thread*2.094395+5.55*h+.96*intro;
    phase+=diverge*(a-3.14)*2.32;
    float width=.018+.18*pow(size,6.)+.055*(1.-depth);
    float r=.092+2.12*pow(h,.82);
    r*=1.+.21*(1.-diverge);
    r*=1.-diverge*.66*depth;
    vec2 strand=vec2(sin(phase)*r,3.47-6.13*h+.28*cos(phase)*(1.-diverge));
    strand+=vec2(cos(a*34.),sin(a*34.))*(width+.24*diverge);
    strand.x*=min(1.,aspect*1.42);
    strand=strand*fit+vec2(0.,5.3*(1.-fit));
    vec2 pos=mix(field,strand/vec2(5.*aspect,5.),gather);
    pos+=sin(gather*3.14159)*.24*vec2(-field.y,field.x);
    vec3 color=mix(vec3(1.,.57,.29),vec3(.77,.87,1.),spark);
    if(thread<.5)color=mix(color,vec3(1.,.33,.41),.47);
    vec3 tint=thread<.5?vec3(1.,.038,.14):thread<1.5?vec3(1.,.54,.07):vec3(.73,.85,1.);
    color=mix(color,tint,gather*(1.-diverge*.69));
    float fade=smoothstep(0.,.075,time)*(1.-smoothstep(9.14+ambient*.3,10.88+.27*depth,intro));
    float flicker=pow(.5+.5*sin(k*885.+intro*(2.+6.*spark)),6.);
    float power=(.22+.61*spark+1.31*flicker)*(.37+.75*depth);
    float brightGrain=step(.988,spark);
    float point=(.008+.022*depth*depth)*(.70+.60*h);
    float beam=smoothstep(6.7,8.44,intro)*(1.-ambient);
    power*=mix(2.42,2.06+.78*cos(phase)-1.10*diverge,beam);
    power*=mix(1.,.86+.5*diverge,gather);
    point*=1.+.5*gather;
    flare=brightGrain;
    if(lines>.5){
        power=(.018+.43*pow(spark,5.))*(1.-endpoint)*streak*2.6;
    }else if(brightGrain>.5){
        point=(.085+.19*depth)*(.74+.48*flicker)*(1.-.66*beam);
        power*=.63-.53*beam;
    }else{
        power*=min(1.,point*pixels);
    }
    light=color*power*fade;
    gl_PointSize=max(1.,pixels*point);
    gl_Position=vec4(pos,0.,1.);
}
