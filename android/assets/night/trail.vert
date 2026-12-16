attribute vec2 uv;
uniform float age,aspect,pixels;
uniform vec2 center;
uniform vec3 hue;
uniform float kind;
varying vec3 col;
void main(){
    float n=uv.x, seed=uv.y, head=1.-step(.001,n);
    float fade=1., size=.032, gain=1.;
    vec2 pos;
    vec2 noise=vec2(sin(seed*277.),cos(seed*458.));
    if(kind==0.){
        float u=clamp(1.+age-.70*n,0.,1.);
        float h=6.+center.y;
        pos=vec2(center.x+sin(3.14*u)*.14,center.y-h*(1.-u)*(1.-.43*u));
        pos+=n*noise*seed*.055;
        fade=(1.-smoothstep(.0,.48,age))*step(age,.70*n);
        size=.018+.022*seed+.13*head;
        gain=.12+.26*seed+head;
    }else{
        float u=clamp((age-1.63*n)/3.31,0.,1.);
        float theta=center.x-2.14*u-6.75*u*u;
        float radius=3.44*(1.-u);
        pos=vec2(cos(theta)*radius*min(1.55,aspect),sin(theta)*radius);
        pos+=noise*sqrt(n)*seed*(.04+.26*step(.69,seed));
        size=.044+.055*seed+.33*head;
        gain=.37+.5*seed+head;
        fade=(1.-smoothstep(3.31,3.67,age))*smoothstep(0.,.14,age-1.63*n);
    }
    col=hue*gain*fade*(1.-n*.98);
    gl_PointSize=max(1.,size*pixels);
    gl_Position=vec4(pos/vec2(aspect*5.,5.),0.,1.);
}
