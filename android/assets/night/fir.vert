attribute vec3 position,aColor;
attribute vec4 aInfo;
uniform float t,aspect,pixels,angle,reveal,fit;
varying vec3 col;
varying vec3 data;
void main(){
    float kind=aInfo.z, seed=aInfo.y;
    float phase=t*(1.+fract(seed)*2.4)+seed*4.;
    float flash=pow(.5+.5*sin(phase),7.);
    float pulse=.60+.21*cos(phase*.76)+.86*flash;
    float size=aInfo.x;
    vec3 p=position;
    float scale=min(1.,aspect*1.42);
    float depth=clamp((3.47-p.y)/6.,.0,1.);
    if(kind==1. || p.z==-3.){
        p.y=mod(p.y+5.-t*(.014+fract(seed)*.14),10.)-5.;
        p.x+=sin(phase*.34)*.11;
    } else if(kind==3.){
        p.x*=scale;
        pulse*=.66*reveal;
    } else {
        float c=cos(angle),s=sin(angle);
        p.xz=mat2(c,-s,s,c)*p.xz;
        float front=smoothstep(-.11-depth*.14,.25+depth*.38,p.z);
        float form=smoothstep(0.,.34,reveal-.58*(1.-depth)-.075*fract(seed*12.));
        p.x*=scale*(1.+(1.-form)*.55);
        p.y-=(1.-form)*.39;
        if(kind==5.) pulse=(.86+.17*flash)*smoothstep(.23,.87,front)*form;
        else pulse*=mix(.02,.77,front)*form;
        if(kind==4.) size*=1.+.44*flash;
    }
    if(position.z!=-3.){
        p.xy*=fit;
        p.y+=5.3*(1.-fit);
        size*=fit;
    }
    float radius=size*pixels;
    gl_PointSize=max(1.,radius);
    gl_Position=vec4(p.xy/vec2(aspect*5.,5.),0.,1.);
    col=aColor*min(1.,radius);
    data=vec3(kind,pulse,flash);
}
