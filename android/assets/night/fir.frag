precision highp float;
varying vec3 col,data;
void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p);
    if(r>=1.)discard;
    float k=data.x;
    if(k==5.){
        vec3 n=vec3(p,sqrt(1.-r*r));
        vec3 light=normalize(vec3(-.52,-.67,.64));
        float diff=max(0.,dot(n,light));
        float shine=pow(max(dot(n,normalize(light+vec3(0.,0.,1.))),0.),55.);
        vec3 c=col*(.23+.78*diff+.42*pow(r,5.))+
            vec3(1.,.98,.84)*(shine+.3*pow(r,9.)+.2*exp(-abs(p.y-.33+p.x*p.x*.14)*24.));
        gl_FragColor=vec4(c,data.y*(1.-smoothstep(.84,1.,r)));
    } else {
        float f=1.-smoothstep(.19,1.,r);
        if(k==2.) f=pow(1.-r,3.);
        if(k==4.) f=exp(-min(abs(p.x),abs(p.y))*42.)*pow(1.-r,2.)*1.67+exp(-r*r*85.)+.18*pow(1.-r,2.);
        gl_FragColor=vec4(col*f*data.y,1.);
    }
}
