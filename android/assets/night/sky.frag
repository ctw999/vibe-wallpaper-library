precision highp float;
varying vec2 v;
uniform float t;
uniform float reveal,intro;
uniform float aspect;
const vec3 cyan=vec3(.025,1.34,.93);
const vec3 lilac=vec3(.69,.39,1.);
vec3 curtain(float x,float y,float phase,vec3 color){
    float z=x+.035*sin(6.*x+phase)+.015*sin(11.*x-phase)+phase*.075;
    float width=.072+.035*cos(10.*z-1.4*phase);
    float edge=.95-.38*x+.101*sin(6.*z-1.12*phase)+.044*sin(16.*z+phase*.4)+.023*cos(29.*z);
    float ray=y-edge;
    float haze=exp(-abs(ray)*6.);
    float crest=exp(-abs(ray)*1.52/width);
    float veil=exp(-max(ray,0.)*3.)*smoothstep(-width,0.,ray);
    float stripe=pow(.5+.5*cos(z*55.+sin(z*43.-phase)*2.),4.);
    float fine=.93+.07*cos(z*343.+sin(z*160.));
    return (color*(.24*crest+.21*haze+(.27+.65*stripe)*veil*fine)+
        vec3(.052,.098,.28)*exp(-abs(ray-.1)*3.))*(.64+.36*cos(z*12.+phase));
}
void main(){
    float x=v.x*2.-1., y=v.y;
    float s=abs(x)+.18*(.68-y);
    float a=t*.17;
    vec3 c=mix(vec3(.036,.032,.096),vec3(.079,.073,.162),.75*(1.-abs(2.*y-1.))+.2*abs(x));
    c+=mix(vec3(.012,.043,.11),vec3(.064,.018,.084),v.x)*smoothstep(.25,.97,y);
    c+=smoothstep(.09,.59,s)*(
        curtain(s,y,a+(x>0.?4.:0.),x<0.?cyan:lilac)*.35+
        curtain(s+.13,y+.08,-a*.73+2.5,x<0.?vec3(.20,.33,.95):vec3(.08,.48,.78))*.145);
    float feet=distance(vec2(x*aspect*.81,y*7.),vec2(0.,1.51));
    c+=vec3(.23,.063,.035)*exp(-feet*3.1)*reveal;
    c+=vec3(.058,.008,.003)*reveal*exp(-abs(x*aspect)*4.)*sin(y*3.14159);
    gl_FragColor=vec4(c*(1.-.55*smoothstep(2.1,3.65,intro)*(1.-smoothstep(7.2,10.6,intro))),1.);
}
