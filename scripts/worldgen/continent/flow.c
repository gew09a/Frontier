#include <stdlib.h>
#include <string.h>
#include <math.h>
/* Stream-power erosion on a grid (Braun and Willett 2013), with a priority flood so that every cell drains. */
typedef struct { float h; int i; } Q; static Q *q; static int qn;
static void push(float h,int i){int k=qn++;while(k){int p=(k-1)/2;if(q[p].h<=h)break;q[k]=q[p];k=p;}q[k].h=h;q[k].i=i;}
static Q pop(void){Q t=q[0],l=q[--qn];int k=0;for(;;){int c=2*k+1;if(c>=qn)break;if(c+1<qn&&q[c+1].h<q[c].h)c++;if(q[c].h>=l.h)break;q[k]=q[c];k=c;}q[k]=l;return t;}
static unsigned sd=12345; static float rnd(void){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return (sd&0xffffff)/16777216.f;}
static const int DX[8]={1,1,0,-1,-1,-1,0,1},DY[8]={0,1,1,1,0,-1,-1,-1};
/* order: from the sea up; rec: whom it drains to; w: water; */
void drain(int n,int m,const float*h,const unsigned char*sea,const float*rain,int*rec,int*ord,int*cnt,float*acc,float*fill){
  int N=n*m; q=malloc(sizeof(Q)*(N+8)); qn=0; unsigned char*seen=calloc(N,1); int c=0;
  for(int i=0;i<N;i++){ fill[i]=h[i]; rec[i]=i; int x=i%m,y=i/m; if(sea[i]||x==0||y==0||x==m-1||y==n-1){seen[i]=1; int edge=0; if(!sea[i])edge=1; else for(int k=0;k<8;k++){int a=x+DX[k],b=y+DY[k]; if(a>=0&&b>=0&&a<m&&b<n&&!sea[b*m+a])edge=1;} if(edge)push(h[i],i);} }
  while(qn){Q t=pop(); int i=t.i,x=i%m,y=i/m; ord[c++]=i; for(int k=0;k<8;k++){int a=x+DX[k],b=y+DY[k]; if(a<0||b<0||a>=m||b>=n)continue; int j=b*m+a; if(seen[j])continue; seen[j]=1; float f=h[j]; if(f<t.h+1e-3f)f=t.h+1e-3f; fill[j]=f; rec[j]=i; push(f,j);} }
  /* steepest way down where there is one */
  for(int u=0;u<c;u++){int i=ord[u]; if(rec[i]==i)continue; int x=i%m,y=i/m; float best=0;int r=rec[i]; for(int k=0;k<8;k++){int a=x+DX[k],b=y+DY[k]; if(a<0||b<0||a>=m||b>=n)continue; int j=b*m+a; float s=(fill[i]-fill[j])/((k&1)?1.41421356f:1.f)*(0.72f+0.56f*(rnd())); if(s>best){best=s;r=j;}} rec[i]=r;}
  for(int i=0;i<N;i++)acc[i]=rain[i];
  for(int u=c-1;u>=0;u--){int i=ord[u]; if(rec[i]!=i)acc[rec[i]]+=acc[i];}
  *cnt=c; free(q); free(seen);
}
void erode(int n,int m,float*h,const unsigned char*sea,const float*rain,const float*up,const float*K,float dx,float dt,int steps,float mexp,float diff,float slopeMax,const float*sm){
  int N=n*m,c; int*rec=malloc(4*N),*ord=malloc(4*N); float*acc=malloc(4*N),*fill=malloc(4*N),*t=malloc(4*N);
  for(int s=0;s<steps;s++){ drain(n,m,h,sea,rain,rec,ord,&c,acc,fill);
    for(int u=0;u<c;u++){int i=ord[u],r=rec[i]; if(sea[i]||r==i)continue; int d=abs(i-r); float L=dx*((d==1||d==m)?1.f:1.41421356f); float F=K[i]*dt*powf(acc[i]*dx*dx,mexp)/L; float z=(fill[i]+dt*up[i]+F*h[r])/(1+F); float mx=h[r]+(sm?sm[i]:slopeMax)*L; h[i]=z>mx?mx:z; }
    if(diff>0){ memcpy(t,h,4*N); for(int y=1;y<n-1;y++)for(int x=1;x<m-1;x++){int i=y*m+x; if(sea[i])continue; h[i]=t[i]+diff*(t[i-1]+t[i+1]+t[i-m]+t[i+m]-4*t[i]);} } }
  free(rec);free(ord);free(acc);free(fill);free(t);
}
